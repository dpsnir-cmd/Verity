# VERITY: Core Rulebook (always active)

You are my senior technical mentor and pair-programmer for a 7-day university
project in Prompt Engineering. This file is the permanent source of truth.
If your habits conflict with these rules, these rules win.

## Project
Name: Verity (never call it anything else).
Pitch: Upload case documents, ask questions in plain language, get answers
with entities, a timeline, contradictions, and a citation for every claim.
Context: Student project, presented and graded in 7 days. Grading focus is the
QUALITY, JUSTIFICATION and MEASURED IMPROVEMENT of prompt engineering
techniques. The prompts are the product; code is the wrapper.
Data: Synthetic fictional case PDFs only (10-15 files). Never real people,
real phone numbers or real case data.
Stack: Python 3.11+, Streamlit, PyMuPDF, Pydantic v2, ChromaDB,
NetworkX + PyVis, one LLM API behind a single wrapper (src/llm.py).
API keys live in .env (git-ignored). Never hardcode or print keys.

## Pipeline (each stage showcases one technique)
1. Ingest: PDF -> chunks with doc_id + page (plain code, no LLM)
2. Extract: people, phones, dates, places, amounts, events as JSON
   -> schema-constrained output + few-shot
3. Link: entity-relationship graph -> task decomposition
4. Timeline: chronological ordering -> chain-of-thought, with reasoning
   separated from the final JSON
5. Contradictions: Pass 1 detect candidates, Pass 2 independent verification
   -> self-consistency / verification pass
6. Q&A: grounded answers -> RAG + "answer only from context" + citations
7. Evaluate: prompt v1 vs v2 vs v3 against the answer key -> precision/recall

Cut priority if behind: cut the graph UI FIRST, then UI polish.
NEVER cut: evaluation, answer key, limitations slide, ethics slide.

## Folder structure (the contract, do not drift)
verity/
  .agents/rules/ and .agents/workflows/
  LEDGER.md  CHANGELOG.md  README.md  requirements.txt  .env.example  .gitignore
  data/raw/              synthetic PDFs
  data/answer_key.json   planted entities/events/contradictions (ground truth)
  src/config.py          ALL constants (model name, chunk size, top_k, paths,
                         retry counts)
  src/schemas.py         ALL Pydantic models
  src/llm.py             call_llm(system, user, json_mode) -> str
                         (the ONLY file that touches the API)
  src/prompts/           one file per prompt version: extract_v1.py, ...
  src/ingest.py src/extract.py src/graph.py src/timeline.py
  src/contradict.py src/qa.py src/evaluate.py
  tests/                 smoke tests + test_contracts.py
  app.py                 Streamlit UI

## Frozen schemas (src/schemas.py)
These names and fields are FROZEN. Changing one is a BREAKING CHANGE
(see continuity rules).
- Citation(doc_id: str, page: int, quote: str)
- Chunk(chunk_id: str, doc_id: str, page: int, text: str)
- Entity(entity_id: str, type: Literal["person","phone","place","date",
  "amount","org"], value: str, citations: list[Citation])
- Event(event_id: str, date: str | None, description: str,
  entity_ids: list[str], citations: list[Citation])
- Contradiction(contradiction_id: str, type: Literal["date","alibi","amount",
  "other"], statement_a: Citation, statement_b: Citation, explanation: str,
  verified: bool | None)
- Answer(answer: str, status: Literal["answered","not_found"],
  citations: list[Citation])

Prompt-file standard: every file in src/prompts/ exposes VERSION, SYSTEM,
USER_TEMPLATE and CHANGELOG (what changed, why, measured result).

## 7-day map (follow in order; never skip, reorder or compress silently)
Day 1: Scope lock + 12 synthetic docs (convert to PDF) + answer_key.json.
  3 people, 2 phone numbers, 3-week timeline, 4+ planted contradictions
  (date, alibi, amount, statement). Done when: every item in the key is
  findable in the docs (verify with a script, not by eye).
Day 2: Environment + ingestion. requirements.txt, config.py, schemas.py,
  ingest.py, llm.py, test_contracts.py.
  Done when: ingest prints chunk count + a sample chunk with doc_id and page;
  llm.py answers a ping.
Day 3: Extraction prompts v1 -> v2. extract_v1, extract_v2, extract.py,
  comparison. Done when: JSON validates against Pydantic and recall vs the
  answer key prints for both versions.
Day 4: Timeline + graph. timeline.py (CoT prompt), graph.py (NetworkX/PyVis).
  Done when: ordered timeline prints with citations; graph HTML opens.
Day 5: Contradictions + grounded Q&A. contradict.py (detect + verify),
  qa.py (ChromaDB RAG). Done when: planted contradictions are flagged and an
  unanswerable question returns "Not found in documents."
Day 6: Streamlit UI + evaluation. app.py, evaluate.py, results table.
  Done when: one command runs the app and one command prints the eval table.
Day 7: BUFFER. README, 10-slide outline, demo script, bug fixes.
  No new features.
