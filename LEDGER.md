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

---

## 7-Day Timeline Milestones
- [ ] **Day 1**: Scope lock + 12 synthetic documents (PDF) + `answer_key.json` + ground-truth verification script.
- [ ] **Day 2**: Environment + ingestion (`ingest.py`, `config.py`, `schemas.py`, `llm.py`, `test_contracts.py`).
- [ ] **Day 3**: Extraction prompt iterations (v1 -> v2), schema validation, recall evaluation vs answer key.
- [ ] **Day 4**: Timeline generation (Chain-of-Thought) + Entity-Relationship graph (`graph.py`).
- [ ] **Day 5**: Contradiction detection (2-pass verification) + Grounded Q&A (RAG + strict citation grounding).
- [ ] **Day 6**: Streamlit UI (`app.py`) + End-to-end evaluation suite (`evaluate.py`).
- [ ] **Day 7**: Buffer, presentation slides, limitations/ethics analysis, demo script.

---

## Decision Log

### 2026-11-19: Day 1 Kickoff & Case Design
- **Decision**: Selected fictional scenario *"The Blackwood Heist"* involving 3 central persons (`Arthur Finch`, `Elena Rostova`, `Marcus Vance`), 2 phone numbers (`+1-555-0143`, `+1-555-0198`), a 3-week timeline (October 10, 2024 to October 31, 2024), and 4 planted contradictions (date, alibi, amount, statement).
- **Rationale**: Ensures deterministic, verifiable ground truth across 12 distinct document types without ambiguity or reliance on unstated background knowledge.
