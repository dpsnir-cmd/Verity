# Verity — Forensic Intelligence & Contradiction Case Room

> **Upload case PDFs, ask questions in plain language, and get grounded answers backed by extracted entities, an interactive force-directed relationship graph, a Chain-of-Thought chronological timeline, two-pass verified contradictions, and exact verbatim page citations.**

Verity is a full-stack forensic intelligence application powered by **FastAPI**, **SQLite**, **React + TypeScript + Tailwind CSS**, and **Google Gemini / OpenAI** (with an offline deterministic simulator for testing).

---

## Core Features

1. **Dynamic Multi-PDF Case Management & Ingestion (`src/ingest.py`)**
   - Drag-and-drop or select one or more `.pdf` files for any new or existing case (plus an optional **Blackwood Heist** benchmark dataset).
   - Extracts page-accurate text into SQLite `chunks` (`doc_id`, 1-based `page`, and extracted text) using **PyMuPDF (`fitz`)**.
   - Handles both compact forensic dossiers and large multi-volume PDFs (thousands of chunks) via representative start/middle/end sampling and batched extraction.

2. **Grounded Q&A — Ask & Investigate (`src/qa.py`, `src/prompts/qa_grounded.py`)**
   - Natural-language investigation bar with starter prompts and live custom queries.
   - Normalizes date formats (`"24th october"` ↔ `"October 24"` ↔ `"Oct 24"`) during chunk retrieval.
   - Automatically injects **Stage 5 Pass-2 verified contradictions** and **Stage 4 timeline events** into the grounded context when analyzing conflicts (e.g., `"explain contradiction 1"`).
   - Enforces strict anti-hallucination, anti-presupposition, and anti-sycophancy guardrails—returning `status: "not_found"` and `"Not found in documents."` when evidence is absent.

3. **Slide-Over Source Evidence Drawer**
   - Clicking any inline citation badge (e.g. `DOC-07 · p.1`) opens the exact extracted PDF page text and highlights the verbatim quoted character span.

4. **Two-Pass Contradiction Detection (`src/contradict.py`)**
   - **Pass 1 (`contradict_p1.py`):** Scans cross-document claims to surface candidate discrepancies.
   - **Pass 2 (`contradict_p2.py`):** Audits each candidate for genuine logical/temporal incompatibility, separating **Verified Contradictions** from **Pruned False Positives** (with explicit rejection reasons).

5. **Interactive Force-Directed Entity Graph (`src/graph.py`, `EntityGraphView.tsx`)**
   - Normalizes whitespace/case, merges unambiguous person aliases, filters out stopwords/junk, and ranks top recurring entities across large corpora.
   - Derives relationship edges from both timeline events and corpus-wide chunk co-occurrence.
   - Interactive SVG canvas with force-directed repulsion/collision spacing, mouse-wheel zoom, drag-to-pan, individual node dragging, hover/click neighbor focus mode, hidden-by-default edge labels, and **Top N** / **Min Weight** density controls.

6. **Chronological Timeline with Chain-of-Thought Reasoning (`src/timeline.py`)**
   - Synthesizes chronologically ordered events with citations and exposes the raw `### Chain-of-Thought Reasoning` block alongside the timeline.

7. **3-Way Prompt Evaluation Benchmark (`src/extract.py`, `src/evaluate.py`)**
   - Compares **`v1`** (Zero-Shot), **`v2`** (Few-Shot + Schema), and **`v3`** (Chain-of-Verification / CoVe) across Precision, Recall, and F1 against `data/answer_key.json`.

---

## Architecture & Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, `lucide-react` | Minimalist Midnight 2-region Case Room UI with 5 analytical views & slide-over evidence drawer |
| **Backend** | FastAPI, Uvicorn, Pydantic v2, PyMuPDF (`fitz`), NetworkX | REST API, PDF ingestion, 7-stage pipeline orchestration, graph construction |
| **Database** | SQLite (`data/verity.db` via `src/db.py`) | Persists `cases`, `documents`, `chunks`, `entities`, `events`, `contradictions`, `qa_history`, and `eval_metrics` |
| **AI / LLM** | Google Gemini REST API (`gemini-3.1-flash-lite`), OpenAI fallback | Single gateway in `src/llm.py` with retries, JSON mode, and `MOCK_LLM=1` simulator fallback |

### Project Structure

```text
Verity/
├── frontend/                  # React + TypeScript + Vite UI
│   ├── src/
│   │   ├── components/        # AskInvestigateView, ContradictionsView, TimelineView,
│   │   │                      # EntityGraphView, PromptEvalView, SlideOverEvidenceDrawer, UploadModal
│   │   ├── services/api.ts    # Typed API client (uses Vite /api proxy)
│   │   └── types/verity.ts    # Frontend TypeScript interfaces
│   └── vite.config.ts         # Dev server + /api proxy to 127.0.0.1:8000
├── src/
│   ├── api.py                 # FastAPI application & REST endpoints
│   ├── db.py                  # SQLite schema & persistence helpers
│   ├── config.py              # Model, chunking, retrieval, and path constants
│   ├── schemas.py             # Frozen Pydantic v2 contracts (Citation, Chunk, Entity, Event, ...)
│   ├── llm.py                 # Single LLM API gateway (Gemini / OpenAI / Mock simulator)
│   ├── ingest.py              # Stage 1: PyMuPDF PDF extraction & chunking
│   ├── extract.py             # Stage 2: Entity/event extraction, alias merging & ranking
│   ├── graph.py               # Stage 3: NetworkX relationship graph builder
│   ├── timeline.py            # Stage 4: CoT chronological timeline synthesis
│   ├── contradict.py          # Stage 5: Two-pass contradiction detection & verification
│   ├── qa.py                  # Stage 6: Date-normalized & contradiction-aware RAG Q&A
│   ├── evaluate.py            # Stage 7: 3-way prompt ablation benchmark
│   └── prompts/               # Versioned prompt modules (v1, v2, v3, CoT, P1/P2, QA)
├── data/
│   ├── raw/                   # Blackwood Heist sample PDFs
│   └── answer_key.json        # Ground-truth benchmark entities, events & contradictions
├── tests/                     # Integration & contract verification tests
├── .env.example               # Template for GEMINI_API_KEY / OPENAI_API_KEY / MOCK_LLM
└── requirements.txt           # Python dependencies
```

---

## Quickstart Guide

### 1. Backend Setup
```powershell
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure API Key
Copy `.env.example` to `.env` and add your **Gemini** or **OpenAI** key (never commit `.env`):
```dotenv
GEMINI_API_KEY=your_gemini_api_key_here
# OPENAI_API_KEY=your_openai_api_key_here
# MOCK_LLM=1   # Optional: deterministic offline simulator for testing
```

### 3. Start the Backend Server
Use `--reload-dir src` so uploading PDFs to `data/cases/` does not trigger a server reload:
```powershell
.\.venv\Scripts\python.exe -m uvicorn src.api:app --host 0.0.0.0 --port 8000 --reload --reload-dir src
```

### 4. Start the Frontend Dev Server
```powershell
cd frontend
npm install
npm run dev
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser.

---

## Key API Endpoints (`src/api.py`)

| Method & Path | Description |
| :--- | :--- |
| `GET /api/health` | Backend health and version check |
| `GET /api/cases` / `POST /api/cases` | List all cases or create a new case |
| `POST /api/cases/{case_id}/upload` | Upload `.pdf` files, extract chunks with PyMuPDF, and persist to SQLite |
| `POST /api/cases/{case_id}/run` | Execute Stages 1–7 (`extract`, `graph`, `timeline`, `contradict`) on stored case chunks |
| `GET /api/cases/{case_id}/summary` | Case metadata, document list, counts, and evaluation metrics |
| `GET /api/cases/{case_id}/entities` | Normalized & ranked entities with citations |
| `GET /api/cases/{case_id}/graph` | Graph `nodes` and relationship `edges` (`source`, `target`, `label`, `weight`) |
| `GET /api/cases/{case_id}/timeline` | Chronological `events` and raw `cot_reasoning` |
| `GET /api/cases/{case_id}/contradictions` | Pass 2 `verified_contradictions` and `pruned_candidates` |
| `POST /api/cases/{case_id}/qa` | Grounded RAG Q&A with verbatim citations and `not_found` guardrail |
| `GET /api/cases/{case_id}/documents/{doc_id}/page/{page}` | Extracted page text + character highlight offsets for the Evidence Drawer |

---

## Running Tests
```powershell
.\.venv\Scripts\python.exe tests\test_api.py
```
