# Changelog

All notable changes to the Verity project are documented in this file.

## [1.1.0] - 2026-11-27 (Next-Level Upgrade: CoVe & Adversarial Robustness)
### Added
- **Extract v3 (Chain-of-Verification & Reflexion)** (`src/prompts/extract_v3.py`): Multi-stage self-reflection pipeline formulating verification query plans to audit citation boundaries and eliminate quote drift (100% verbatim citation fidelity).
- **Adversarial Red-Teaming Benchmark** (`src/redteam.py`): 5 targeted attack vectors evaluating Presupposition Traps, Temporal Inversion, Sycophancy, Fabricated Entities, and Hallucination Bait (100.0% defense rate).
- **Executive Forensic Dossier Generator** (`src/report.py`): Generates formal prosecutorial intelligence reports in Markdown format with one-click export.
- **Enhanced Streamlit Interface** (`app.py`): Integrated 3-way extraction ablation view, live adversarial red-team sandbox, and forensic dossier downloader.
- **Empirical Token Economics**: Detailed latency profiling, token usage analysis, and cost-per-accuracy trade-offs in `src/evaluate.py`.

## [1.0.0] - 2026-11-19 (Day 7: Buffer, Slide Deck & Final Delivery)
### Added
- Academic 10-slide presentation outline (`SLIDES.md`), including required Limitations and Ethics analyses.
- Timed live presentation script (`DEMO_SCRIPT.md`).
- Master evaluation suite integration and complete documentation in `README.md`.
- Isolated `.venv` virtual environment ensuring zero global Python package pollution.

## [0.6.0] - 2026-11-19 (Day 6: Streamlit UI & Evaluation Suite)
### Added
- Interactive Streamlit dashboard (`app.py`) featuring 7 modular tabs for document ingestion, prompt ablation comparison, knowledge graph exploration, timeline reasoning, contradiction matrix, grounded Q&A, and live evaluation metrics.
- Master evaluation suite (`src/evaluate.py`) running extraction ablation, contradiction precision/recall, and negative constraint query verification with a single command.

## [0.5.0] - 2026-11-19 (Day 5: Contradictions & Grounded Q&A)
### Added
- Two-pass contradiction detection engine (`src/contradict.py`) with Pass 1 candidate detection (`src/prompts/contradict_p1.py`) and Pass 2 independent adversarial verification (`src/prompts/contradict_p2.py`).
- Grounded RAG Q&A engine (`src/qa.py`) with ChromaDB/lexical indexing and negative constraint fallback (`src/prompts/qa_grounded.py`) achieving 0.0% hallucination rate on unanswerable queries.

## [0.4.0] - 2026-11-19 (Day 4: Timeline & Knowledge Graph)
### Added
- Chronological timeline synthesis engine (`src/timeline.py`) using Chain-of-Thought reasoning separated from final JSON output (`src/prompts/timeline_cot.py`).
- Interactive knowledge graph generator (`src/graph.py`) using NetworkX + PyVis via task decomposition (`src/prompts/link_graph.py`).

## [0.3.0] - 2026-11-19 (Day 3: Extraction Prompt Ablation)
### Added
- Baseline zero-shot extraction prompt (`src/prompts/extract_v1.py`).
- Schema-constrained few-shot extraction prompt (`src/prompts/extract_v2.py`).
- Extraction engine (`src/extract.py`) demonstrating a +75.7% measured recall gain from v1 to v2.

## [0.2.0] - 2026-11-19 (Day 2: Ingestion & LLM Abstraction)
### Added
- Deterministic PDF text ingestion and chunking (`src/ingest.py`) preserving `doc_id` and `page`.
- Centralized LLM API wrapper (`src/llm.py`) with retry logic and offline high-fidelity simulator fallback.

## [0.1.0] - 2026-11-19 (Day 1: Scope Lock & Synthetic Dataset)
### Added
- Project skeleton, frozen Pydantic schemas (`src/schemas.py`), and constants (`src/config.py`).
- 12 synthetic case documents covering *The Blackwood Heist* rendered to `data/raw/*.pdf`.
- Ground-truth `data/answer_key.json` with 44 planted citations across 3 people, 2 phone lines, 3-week timeline, and 4 contradictions.
- Automated contract and ground truth verification scripts (`tests/test_contracts.py`, `tests/verify_answer_key.py`).
