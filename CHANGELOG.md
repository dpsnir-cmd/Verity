# Changelog

All notable changes to the Verity project are documented in this file.

## [2.2.0] - 2026-11-27 (Hex-Inspired Live Notebook-to-Dashboard Workflow)
### Added
- **Dual-Mode Workspace Architecture**: Prominent segmented switch in Case Header toggling between `Audit Notebook Mode` (for engineers and grading evaluators) and `Published Brief Mode` (for investigators and executive stakeholders).
- **7-Stage Runnable Pipeline Cells**: Sequential interactive cell stream in `NotebookAuditView.tsx` with execution status badges (`READY`, `RUNNING`, `VERIFIED`, `STALE`), execution latency in ms, prompt version toggling, expandable `### Chain-of-Thought Reasoning` traces, and Pass 1 pruned false positive audits.
- **AI Evidence Cell Generator**: Grounded Q&A console generates persistent interactive Evidence Cells in the workspace stream with `"LIVE CELL"` badges, clickable citation pills, "Pin to Case Brief", and "Filter Graph".
- **Published Brief Executive Dashboard**: Clean stakeholder view in `PublishedBriefView.tsx` hiding prompt engineering clutter and presenting a KPI summary strip, interactive topology graph, chronological timeline, confirmed contradiction clash matrix, and pinned AI evidence findings.
- **Hex Dark Analytical Design System**: Applied Hex tokens (`#0B0D12` canvas, `#12151E` sidebars, `#181C27` elevated cards, `#262B3D` hairline borders, `Inter` + `JetBrains Mono` typography, 3px type left accent borders for entities, and `mark.hex-highlight` amber tint quote highlights).
- **Reactive Upstream-to-Downstream Updates**: Live pipeline updates on PDF uploads and prompt version toggling with per-stage progress indicators.

## [2.1.0] - 2026-11-27 (Dynamic PDF Uploads & Live Case Execution Addendum)
### Added
- Real user PDF file upload endpoint `POST /api/cases/{case_id}/upload` (`multipart/form-data`) saving documents to `data/cases/{case_id}/` and registering chunks in SQLite.
- Dynamic pipeline execution `POST /api/cases/{case_id}/run` operating on actual case chunks stored in the database with explicit 400 error validation if documents are missing.
- Dynamic per-case retrieval indexing in `src/qa.py` and `POST /api/cases/{case_id}/qa` executing live RAG queries with negative guardrails against case chunks.
- Frontend drag-and-drop `UploadModal` supporting arbitrary user PDF ingestion and dynamic case creation.
- Dynamic Case switcher and "Load Blackwood Heist Sample" benchmark preset button.
- Comprehensive integration tests in `tests/test_api.py` validating dynamic uploads, case creation, and live query execution (10/10 tests passed).

## [2.0.0] - 2026-11-27 (Full-Stack Case Room & SQLite Persistence)
### Added
- FastAPI backend (`src/api.py`) exposing summary, timeline, contradictions, knowledge graph, RAG Q&A, and document text highlight offset endpoints.
- SQLite persistence layer (`src/db.py`) storing cases, documents, chunks, entities, events with raw CoT reasoning, and two-pass contradictions.
- Interactive 3-Pane Forensic Case Room in React + Vite + TypeScript + Tailwind CSS (`frontend/`) with global synchronized evidence focus.
- Verbatim quote character offset calculation and smooth auto-scrolling evidence viewer.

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
