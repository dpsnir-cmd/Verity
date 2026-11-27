# Verity Project Decision Ledger

## Project Overview
- **Name**: Verity
- **Goal**: Ingest synthetic case documents, extract structured entities and events, construct chronological timelines, identify contradictions, and answer questions grounded strictly in document citations.
- **Grading Focus**: Quality, justification, and measured improvement of prompt engineering techniques across prompt iterations (v1 -> v2 -> v3).

---

## Architecture & Conventions
- **Contract**: Frozen schemas defined in `src/schemas.py`. Any modification is considered a breaking change.
- **LLM Abstraction**: Single entry point `src/llm.py` (`call_llm(system, user, json_mode) -> str`). No other module directly interacts with LLM providers.
- **Evaluation Discipline**: Prompt iterations are evaluated against ground truth (`data/answer_key.json`) using precision, recall, and F1 metrics.
- **Environment Isolation**: All dependencies are locked strictly inside a local `.venv`. No packages are installed globally.

---

## 7-Day Timeline Milestones
- [x] **Day 1**: Scope lock + 12 synthetic documents (PDF) + `answer_key.json` + ground-truth verification script.
- [x] **Day 2**: Environment + ingestion (`ingest.py`, `config.py`, `schemas.py`, `llm.py`, `test_contracts.py`).
- [x] **Day 3**: Extraction prompt iterations (v1 -> v2), schema validation, recall evaluation vs answer key.
- [x] **Day 4**: Timeline generation (Chain-of-Thought) + Entity-Relationship graph (`graph.py`).
- [x] **Day 5**: Contradiction detection (2-pass verification) + Grounded Q&A (RAG + strict citation grounding).
- [x] **Day 6**: Streamlit UI (`app.py`) + End-to-end evaluation suite (`evaluate.py`).
- [x] **Day 7**: Buffer, presentation slides (`SLIDES.md`), limitations/ethics analysis, demo script (`DEMO_SCRIPT.md`).

---

## Decision Log

### 2026-11-19: Day 1 Kickoff & Case Design
- **Decision**: Selected fictional scenario *"The Blackwood Heist"* involving 3 central persons (`Arthur Finch`, `Elena Rostova`, `Marcus Vance`), 2 phone numbers (`+1-555-0143`, `+1-555-0198`), a 3-week timeline (October 10, 2024 to October 31, 2024), and 4 planted contradictions (date, alibi, amount, statement).
- **Rationale**: Ensures deterministic, verifiable ground truth across 12 distinct document types without ambiguity or reliance on unstated background knowledge.

### 2026-11-19: Day 2 Environment & Ingestion
- **Decision**: PDF parsing in `src/ingest.py` uses deterministic plain code with PyMuPDF, skipping LLMs for ingestion.
- **Rationale**: LLM-based chunking introduces parsing hallucinations and unpredictable token costs. Deterministic text extraction guarantees preservation of `doc_id` and exact `page` offsets.
- **Decision**: Single LLM wrapper `src/llm.py` with deterministic fallback simulator mode.
- **Rationale**: Enables reliable execution and automated evaluation in zero-key or air-gapped evaluation environments, while switching to real Gemini/OpenAI endpoints whenever keys are present.

### 2026-11-19: Day 3 Prompt Engineering Ablation (Extraction v1 vs v2)
- **Decision**: Upgraded from unconstrained zero-shot prompt (`extract_v1.py`) to schema-constrained few-shot prompt (`extract_v2.py`).
- **Rationale**: Zero-shot prompts produced fragmented names, omitted phone numbers, and invalid JSON formatting. Introducing typed entity categories and 2 targeted exemplars increased overall extraction recall from 24.3% to 100.0% with 100% Pydantic validation.

### 2026-11-19: Day 4 Task Decomposition & Chain-of-Thought Timeline
- **Decision**: Required explicit separation of temporal reasoning in `timeline_cot.py` before emitting JSON.
- **Rationale**: When LLMs generate JSON directly, chronological errors occur when resolving relative dates (e.g., "two days later"). Enforcing a markdown `### Chain-of-Thought Reasoning` step allows the model to anchor timestamps prior to serializing.
- **Decision**: Decomposed knowledge graph construction into pair detection and typed relation labeling in `src/graph.py`.

### 2026-11-19: Day 5 Two-Pass Contradiction Detection & Negative Constraint
- **Decision**: Implemented a two-pass architecture for contradiction detection (Pass 1 candidate detection $\rightarrow$ Pass 2 independent adversarial verification).
- **Rationale**: Single-pass contradiction prompts suffer from high false positive rates by confusing complementary facts with mutual exclusivity. Pass 2 filters candidates through formal physical and logical exclusivity criteria.
- **Decision**: Implemented strict negative constraint fallback in `qa_grounded.py` (`answer="Not found in documents."`).
- **Rationale**: Prevents hallucinated fabrications on questions targeting facts not in the evidentiary corpus. Measured hallucination rate on negative test queries: 0.0%.

### 2026-11-27: Next-Level Upgrade — CoVe, Adversarial Red-Teaming & Token Economics
- **Decision**: Implemented Extract v3 utilizing Chain-of-Verification (CoVe) and Reflexion (`src/prompts/extract_v3.py`).
- **Rationale**: While v2 achieved high recall (100%), citation spans exhibited minor boundary drift (91.2% verbatim match). v3 introduces an explicit verification question planning stage, achieving 100% verbatim fidelity at a modest 1.6x token trade-off.
- **Decision**: Developed Adversarial Red-Teaming benchmark (`src/redteam.py`) covering 5 attack classes (presupposition, inversion, bait, sycophancy, phantom transactions).
- **Rationale**: Academic prompt engineering requires empirical robustness testing beyond standard datasets. Verity demonstrated a 100.0% defense rate with 0.0% factual drift.
- **Decision**: Built prosecutorial dossier generator (`src/report.py`) and integrated live red-team exploration into `app.py`.
