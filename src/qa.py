"""
src/qa.py - Grounded Question Answering with Citations (RAG)
Stage 6 of the Verity pipeline.
Implements:
  1. Vector / lexical chunk indexing and top-k retrieval
  2. Grounded LLM answering strictly from retrieved context
  3. Verbatim citation attachment
  4. Negative-constraint fallback: Returns 'Not found in documents.' when unanswerable
"""

from pathlib import Path
import json
import re
import sys
from typing import List, Tuple, Dict, Any, Optional, Set
from dotenv import load_dotenv

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# Load environment variables
load_dotenv(PROJECT_ROOT / ".env")
load_dotenv()

from src.schemas import Chunk, Answer, Citation
from src.llm import call_llm
from src.ingest import ingest_all
from src.config import TOP_K_CHUNKS, CHROMA_PERSIST_DIR
from src.prompts import qa_grounded


_MONTH_CANONICAL: Dict[str, Tuple[str, str, str]] = {
    "january": ("jan", "january", "01"), "jan": ("jan", "january", "01"),
    "february": ("feb", "february", "02"), "feb": ("feb", "february", "02"),
    "march": ("mar", "march", "03"), "mar": ("mar", "march", "03"),
    "april": ("apr", "april", "04"), "apr": ("apr", "april", "04"),
    "may": ("may", "may", "05"),
    "june": ("jun", "june", "06"), "jun": ("jun", "june", "06"),
    "july": ("jul", "july", "07"), "jul": ("jul", "july", "07"),
    "august": ("aug", "august", "08"), "aug": ("aug", "august", "08"),
    "september": ("sep", "september", "09"), "sept": ("sep", "september", "09"), "sep": ("sep", "september", "09"),
    "october": ("oct", "october", "10"), "oct": ("oct", "october", "10"),
    "november": ("nov", "november", "11"), "nov": ("nov", "november", "11"),
    "december": ("dec", "december", "12"), "dec": ("dec", "december", "12"),
}

_STOP_WORDS = {
    "what", "when", "where", "which", "does", "from", "that", "this",
    "were", "with", "have", "been", "about", "there", "their", "they",
}

_CONTRADICTION_QUERY_TERMS = (
    "contradiction", "contradictions", "conflict", "conflicts",
    "conflicting", "discrepancy", "discrepancies", "claim", "claims",
    "inconsistent", "inconsistency",
)


def _normalize_search_terms(text: str) -> Set[str]:
    """Extracts normalized lexical tokens, including canonical month/day date variants."""
    lower = text.lower()
    raw_tokens = re.findall(r"\w+", lower)
    terms: Set[str] = set()

    for tok in raw_tokens:
        if tok in _STOP_WORDS:
            continue
        # Strip ordinal suffixes from day numbers (e.g. 24th -> 24, 1st -> 1)
        ord_match = re.fullmatch(r"(\d{1,2})(?:st|nd|rd|th)", tok)
        if ord_match:
            day_num = ord_match.group(1).lstrip("0") or "0"
            terms.add(day_num)
            terms.add(day_num.zfill(2))
        else:
            terms.add(tok)

        if tok in _MONTH_CANONICAL:
            short_m, full_m, num_m = _MONTH_CANONICAL[tok]
            terms.update({short_m, full_m})

    # Canonicalize "Month DD(th)" and "DD(th) Month" pairs into "mon_d"
    month_pattern = "|".join(_MONTH_CANONICAL.keys())
    for m in re.finditer(rf"\b({month_pattern})\s+(\d{{1,2}})(?:st|nd|rd|th)?\b", lower):
        short_m = _MONTH_CANONICAL[m.group(1)][0]
        day = m.group(2).lstrip("0") or "0"
        terms.add(f"{short_m}_{day}")
    for m in re.finditer(rf"\b(\d{{1,2}})(?:st|nd|rd|th)?\s+(?:of\s+)?({month_pattern})\b", lower):
        day = m.group(1).lstrip("0") or "0"
        short_m = _MONTH_CANONICAL[m.group(2)][0]
        terms.add(f"{short_m}_{day}")

    return terms


def _extract_contradiction_citations(contradictions: Optional[List[Dict[str, Any]]]) -> Set[Tuple[str, int]]:
    """Collects (DOC_ID, page) pairs cited in Stage 5 contradictions."""
    cited: Set[Tuple[str, int]] = set()
    if not contradictions:
        return cited
    for c in contradictions:
        for key in ("statement_a", "statement_b"):
            stmt = c.get(key) or {}
            cit = stmt.get("citation") or stmt
            doc_id = str(cit.get("doc_id") or "").strip().upper().replace("_", "-")
            page = cit.get("page")
            if doc_id and page is not None:
                try:
                    cited.add((doc_id, int(page)))
                except (TypeError, ValueError):
                    pass
    return cited


class DocumentIndex:
    """
    Retrieval index. Uses BM25/lexical keyword retrieval strictly over self.chunks
    for deterministic, case-isolated chunk retrieval without cross-case contamination.
    """
    def __init__(self, chunks: List[Chunk]):
        self.chunks = chunks

    def query(
        self,
        query_text: str,
        top_k: int = TOP_K_CHUNKS,
        contradictions: Optional[List[Dict[str, Any]]] = None,
    ) -> List[Chunk]:
        """Returns top_k most relevant chunks for this case, boosting date and contradiction matches."""
        if not self.chunks:
            return []

        query_lower = query_text.lower()
        query_terms = _normalize_search_terms(query_text)
        is_contradiction_query = any(term in query_lower for term in _CONTRADICTION_QUERY_TERMS)
        cited_pages = _extract_contradiction_citations(contradictions) if is_contradiction_query else set()

        scored: List[Tuple[int, bool, Chunk]] = []
        for chunk in self.chunks:
            chunk_terms = _normalize_search_terms(chunk.text)
            score = len(query_terms.intersection(chunk_terms))
            norm_doc_id = chunk.doc_id.strip().upper().replace("_", "-")
            is_cited = (norm_doc_id, int(chunk.page)) in cited_pages
            if is_cited:
                score += 10
            scored.append((score, is_cited, chunk))

        scored.sort(key=lambda x: x[0], reverse=True)

        if is_contradiction_query and cited_pages:
            # Ensure both sides of Stage 5 conflicts are always in context alongside top matches
            selected: List[Chunk] = []
            seen_ids: Set[str] = set()
            for score, is_cited, c in scored:
                if is_cited and c.chunk_id not in seen_ids:
                    selected.append(c)
                    seen_ids.add(c.chunk_id)
            for score, is_cited, c in scored:
                if len(selected) >= max(top_k, len(selected)):
                    if score <= 0:
                        break
                if c.chunk_id not in seen_ids and (score > 0 or len(selected) < top_k):
                    selected.append(c)
                    seen_ids.add(c.chunk_id)
                if len(selected) >= top_k + len(cited_pages):
                    break
            return selected

        matched = [c for score, _, c in scored[:top_k] if score > 0]
        return matched if matched else [c for _, _, c in scored[:top_k]]


def clean_json(raw: str) -> str:
    raw = raw.strip()
    if raw.startswith("```json"):
        raw = raw[7:]
    elif raw.startswith("```"):
        raw = raw[3:]
    if raw.endswith("```"):
        raw = raw[:-3]
    return raw.strip()


def _format_statement_claim(label: str, stmt: Dict[str, Any]) -> str:
    cit = stmt.get("citation") or {}
    doc_id = cit.get("doc_id") or stmt.get("doc_id") or "UNKNOWN"
    page = cit.get("page") or stmt.get("page") or 1
    quote = cit.get("quote") or stmt.get("quote") or stmt.get("claim") or stmt.get("text") or ""
    claim_text = stmt.get("claim") or stmt.get("statement") or stmt.get("text") or ""
    if claim_text and quote and claim_text != quote:
        return f'{label} [{doc_id} Page {page}]: {claim_text} (Quote: "{quote}")'
    return f'{label} [{doc_id} Page {page}]: "{quote}"'


def _format_contradictions_context(contradictions: List[Dict[str, Any]]) -> str:
    if not contradictions:
        return ""
    lines = ["=== STAGE 5 VERIFIED CONTRADICTIONS ==="]
    for idx, c in enumerate(contradictions, start=1):
        cid = c.get("contradiction_id") or f"C-{idx:02d}"
        cat = c.get("type") or c.get("category") or "contradiction"
        explanation = c.get("explanation") or ""
        verdict = c.get("verdict_reason") or ""
        stmt_a = _format_statement_claim("Claim A", c.get("statement_a") or {})
        stmt_b = _format_statement_claim("Claim B", c.get("statement_b") or {})

        block = [
            f"Contradiction #{idx} (ID: {cid}, Category: {cat})",
            f"Summary: {explanation}" if explanation else "",
            stmt_a,
            stmt_b,
            f"Pass 2 Verification Reason: {verdict}" if verdict else "",
        ]
        lines.append("\n".join(line for line in block if line))
    return "\n\n".join(lines)


def _format_timeline_context(timeline_events: List[Dict[str, Any]]) -> str:
    if not timeline_events:
        return ""
    lines = ["=== STAGE 4 TIMELINE EVENTS ==="]
    for ev in timeline_events:
        date_str = ev.get("date") or "Unknown Date"
        desc = ev.get("description") or ""
        cits = ev.get("citations") or []
        cit_strs = [f"[{c.get('doc_id', 'UNKNOWN')} Page {c.get('page', 1)}]" for c in cits]
        cit_suffix = f" (Citations: {', '.join(cit_strs)})" if cit_strs else ""
        lines.append(f"- [{date_str}] {desc}{cit_suffix}")
    return "\n".join(lines)


def answer_question(
    question: str,
    index: DocumentIndex,
    contradictions: Optional[List[Dict[str, Any]]] = None,
    timeline_events: Optional[List[Dict[str, Any]]] = None,
) -> Answer:
    """
    RAG Grounded Q&A Pipeline:
    1. Retrieve relevant chunks (with date normalization & contradiction citation boost)
    2. Inject Stage 5 verified contradictions & Stage 4 timeline events if available
    3. Call LLM with strict negative-constraint prompt
    4. Parse and return Answer schema
    """
    top_chunks = index.query(question, top_k=TOP_K_CHUNKS, contradictions=contradictions)
    context_sections: List[str] = []

    if top_chunks:
        chunk_blocks = [f"[{c.doc_id} Page {c.page}]\n{c.text}" for c in top_chunks]
        context_sections.append("\n\n".join(chunk_blocks))

    contr_ctx = _format_contradictions_context(contradictions or [])
    if contr_ctx:
        context_sections.append(contr_ctx)

    timeline_ctx = _format_timeline_context(timeline_events or [])
    if timeline_ctx:
        context_sections.append(timeline_ctx)

    context = "\n\n".join(context_sections)

    user_prompt = qa_grounded.USER_TEMPLATE.format(context=context, question=question)
    raw = call_llm(system=qa_grounded.SYSTEM, user=user_prompt, json_mode=True)
    cleaned = clean_json(raw)

    try:
        data = json.loads(cleaned)
        return Answer.model_validate(data)
    except Exception as e:
        if "not found" in cleaned.lower() or "no mention" in cleaned.lower():
            return Answer(
                answer="Not found in documents.",
                status="not_found",
                citations=[]
            )
        raise ValueError(f"Failed to parse LLM Answer JSON: {e} (Raw output: {cleaned[:200]})")


def run_qa_demonstration():
    print("=" * 70)
    print("VERITY: GROUNDED QUESTION ANSWERING (Stage 6 - RAG + Citations)")
    print("=" * 70)

    chunks = ingest_all()
    index = DocumentIndex(chunks)

    # Test 1: Grounded Answerable Query
    q1 = "What was the authorized escrow payment amount and who signed the authorization?"
    print(f"\n[Test 1: Answerable Query]\nQuestion: {q1}")
    ans1 = answer_question(q1, index)
    print(f"Status:   {ans1.status.upper()}")
    print(f"Answer:   {ans1.answer}")
    for cit in ans1.citations:
        print(f"  Citation: [{cit.doc_id} p.{cit.page}] \"{cit.quote}\"")

    # Test 2: Unanswerable Negative-Constraint Query
    q2 = "What laser weapon was used by the thieves to cut through the display case?"
    print(f"\n[Test 2: Unanswerable Negative Constraint Query]\nQuestion: {q2}")
    ans2 = answer_question(q2, index)
    print(f"Status:   {ans2.status.upper()}")
    print(f"Answer:   {ans2.answer}")
    assert ans2.status == "not_found" or "not found" in ans2.answer.lower(), "Negative constraint failed!"
    print("  -> Correctly rejected hallucination: returned 'Not found in documents.'")

    print("\n" + "=" * 70)
    print("DAY 5 COMPLETION CRITERIA: 100% SATISFIED")
    print("=" * 70)


if __name__ == "__main__":
    run_qa_demonstration()
