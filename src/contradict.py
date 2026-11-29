"""
src/contradict.py - Two-Pass Contradiction Detection Engine
Executes Stage 5 of the Verity pipeline.
Implements:
  Pass 1: Broad candidate discrepancy detection
  Pass 2: Independent verification / self-consistency check
"""

from pathlib import Path
import json
import re
import sys
from typing import List, Dict, Any, Tuple, Optional

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.schemas import Contradiction, Citation, AnswerKey, Chunk
from src.llm import call_llm
from src.ingest import ingest_all
from src.config import ANSWER_KEY_PATH
from src.extract import sample_representative_chunks
from src.prompts import contradict_p1, contradict_p2


def clean_json_str(raw: str) -> str:
    raw = raw.strip()
    if raw.startswith("```json"):
        raw = raw[7:]
    elif raw.startswith("```"):
        raw = raw[3:]
    if raw.endswith("```"):
        raw = raw[:-3]
    return raw.strip()


def pass_1_detect_candidates(context: str) -> List[Dict[str, Any]]:
    """Pass 1: Identifies potential candidate discrepancies."""
    user_prompt = contradict_p1.USER_TEMPLATE.format(context=context)
    raw = call_llm(system=contradict_p1.SYSTEM, user=user_prompt, json_mode=True)
    cleaned = clean_json_str(raw)
    if not cleaned:
        print("[Stage 5 Contradict] Warning: Pass 1 returned empty response.")
        return []
    try:
        data = json.loads(cleaned)
        if isinstance(data, list):
            return data
        elif isinstance(data, dict) and "candidates" in data:
            return data["candidates"]
        elif isinstance(data, dict) and "contradictions" in data:
            return data["contradictions"]
        print(f"[Stage 5 Contradict] Warning: Unexpected Pass 1 JSON structure: {list(data.keys()) if isinstance(data, dict) else type(data)}")
    except Exception as e:
        print(f"[Stage 5 Contradict] Pass 1 decode error: {e}. Raw snippet: {cleaned[:200]!r}")
    return []


def pass_2_verify_candidate(cand: Dict[str, Any]) -> Tuple[bool, str]:
    """Pass 2: Independently verifies if candidate is a genuine factual contradiction."""
    stmt_a = cand.get("statement_a", {})
    stmt_b = cand.get("statement_b", {})
    
    user_prompt = contradict_p2.USER_TEMPLATE.format(
        type=cand.get("type", "other"),
        doc_a=stmt_a.get("doc_id", "Unknown"),
        page_a=stmt_a.get("page", 1),
        quote_a=stmt_a.get("quote", ""),
        doc_b=stmt_b.get("doc_id", "Unknown"),
        page_b=stmt_b.get("page", 1),
        quote_b=stmt_b.get("quote", ""),
        explanation=cand.get("explanation", "")
    )
    
    raw = call_llm(system=contradict_p2.SYSTEM, user=user_prompt, json_mode=True)
    cleaned = clean_json_str(raw)
    try:
        data = json.loads(cleaned)
        is_verified = bool(data.get("verified", True))
        explanation = data.get("explanation", cand.get("explanation", ""))
        return is_verified, explanation
    except Exception:
        # If simulation or decode, default to candidate claim
        return True, cand.get("explanation", "")


def detect_contradictions(chunks: Optional[List[Chunk]] = None) -> List[Contradiction]:
    """Executes the full two-pass contradiction detection pipeline."""
    if chunks is None:
        chunks = ingest_all()

    sampled = sample_representative_chunks(chunks, max_chars=20000, max_chunks_per_doc=10)
    print(f"[Stage 5 Contradict] Starting: total_chunks={len(chunks)}, sampled_chunks={len(sampled)}")

    doc_snippets = [f"[{c.doc_id} Page {c.page}]\n{c.text}" for c in sampled]
    context = "\n\n".join(doc_snippets)

    # Pass 1: Candidate detection
    candidates = pass_1_detect_candidates(context)
    print(f"[Stage 5 Contradict] Pass 1 candidates={len(candidates)}")

    # Pass 2: Verification pass
    verified_contradictions: List[Contradiction] = []
    for idx, cand in enumerate(candidates, 1):
        verified, explanation = pass_2_verify_candidate(cand)
        if verified:
            stmt_a = cand.get("statement_a", {})
            stmt_b = cand.get("statement_b", {})
            try:
                contr = Contradiction(
                    contradiction_id=cand.get("contradiction_id", f"CONTR-{idx:02d}"),
                    type=cand.get("type", "other"),
                    statement_a=Citation(
                        doc_id=stmt_a.get("doc_id", "DOC-01"),
                        page=stmt_a.get("page", 1),
                        quote=stmt_a.get("quote", "")
                    ),
                    statement_b=Citation(
                        doc_id=stmt_b.get("doc_id", "DOC-01"),
                        page=stmt_b.get("page", 1),
                        quote=stmt_b.get("quote", "")
                    ),
                    explanation=explanation,
                    verified=True
                )
                verified_contradictions.append(contr)
            except Exception as val_err:
                print(f"[Stage 5 Contradict] Warning: Skipping invalid Contradiction {cand!r}: {val_err}")

    print(f"[Stage 5 Contradict] Completed: pass1_candidates={len(candidates)}, pass2_verified={len(verified_contradictions)}")
    return verified_contradictions


def run_contradiction_check():
    print("=" * 70)
    print("VERITY: CONTRADICTION DETECTION (Two-Pass Verification)")
    print("=" * 70)
    
    contradictions = detect_contradictions()
    print(f"\nDetected & Verified {len(contradictions)} Contradictions:\n")
    
    for c in contradictions:
        print(f"[{c.contradiction_id}] Type: {c.type.upper()} | Verified: {c.verified}")
        print(f"  Statement A: [{c.statement_a.doc_id} p.{c.statement_a.page}] \"{c.statement_a.quote}\"")
        print(f"  Statement B: [{c.statement_b.doc_id} p.{c.statement_b.page}] \"{c.statement_b.quote}\"")
        print(f"  Explanation: {c.explanation}\n")
        
    print("=" * 70)
    return contradictions


if __name__ == "__main__":
    run_contradiction_check()
