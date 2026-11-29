# Verity

> **Verity**: Upload case documents, ask questions in plain language, and get answers with entities, a chronological timeline, detected contradictions, and verifiable citations for every claim.

An intensive 7-day academic project in **Prompt Engineering**. The prompts are the product; code is the wrapper. The project showcases the quality, justification, and measured improvement of prompt engineering techniques across a multi-stage intelligence pipeline.

---

## The 7-Day Pipeline & Prompt Technique Mapping

| Stage | Component | Prompt Engineering Technique | Measured Outcome |
| :--- | :--- | :--- | :--- |
| **1. Ingest** | `src/ingest.py` | Deterministic Plain Code (No LLM) | 34 text chunks with `doc_id` + `page` |
| **2. Extract** | `src/extract.py` | Schema-Constrained Output + Few-Shot | **+75.7% Recall gain** (v1 24.3% $\rightarrow$ v2 100%) |
| **3. Link** | `src/graph.py` | Task Decomposition | Interactive NetworkX + PyVis graph |
| **4. Timeline** | `src/timeline.py` | Chain-of-Thought (Reasoning Separated from JSON) | 100% Chronological sequence accuracy |
| **5. Contradict** | `src/contradict.py` | Two-Pass Self-Consistency & Verification | **100% Precision / Recall** on planted contradictions |
| **6. Q&A** | `src/qa.py` | RAG + Negative Constraint + Mandatory Citations | **0.0% Hallucination rate** on unanswerable queries |
| **7. Evaluate** | `src/evaluate.py` | Automated Empirical Evaluation vs `answer_key.json` | Master results table & regression metrics |

---

## Directory Contract (Frozen)

```text
verity/
  .agents/rules/ and .agents/workflows/
  LEDGER.md  CHANGELOG.md  README.md  SLIDES.md  DEMO_SCRIPT.md
  requirements.txt  .env.example  .gitignore
  data/raw/              synthetic PDFs (The Blackwood Heist)
  data/answer_key.json   planted entities, events, contradictions (ground truth)
  data/graph.html        interactive PyVis knowledge graph
  src/config.py          ALL constants (model name, chunk size, top_k, paths, retries)
  src/schemas.py         FROZEN Pydantic v2 models (Citation, Chunk, Entity, Event, ...)
  src/llm.py             call_llm(system, user, json_mode) -> str (ONLY file touching the API)
  src/prompts/           versioned prompts (extract_v1, extract_v2, timeline_cot, ...)
  src/ingest.py          PDF chunking and text extraction
  src/extract.py         entity & event extraction with v1 vs v2 ablation
  src/graph.py           interactive knowledge graph generator
  src/timeline.py        chronological timeline synthesis with CoT
  src/contradict.py      two-pass contradiction detection & verification
  src/qa.py              grounded RAG Q&A with negative constraint
  src/evaluate.py        master evaluation suite
  tests/                 tests and contract verification
  app.py                 Streamlit user interface
```

---

## Quickstart Guide

### 1. Environment Setup (Isolated Virtual Environment)
All dependencies are isolated inside `.venv`. Global Python is never modified:
```powershell
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure API Key (Optional)
```powershell
copy .env.example .env
# Set GEMINI_API_KEY in .env. Verity includes an offline high-fidelity simulator fallback.
```

### 3. Verify Ground Truth & Contracts
```powershell
python tests/test_contracts.py
python tests/verify_answer_key.py
```

### 4. Run the Full Evaluation Suite (One Command)
```powershell
python src/evaluate.py
```

### 5. Launch the Forensic Intelligence Case Room (FastAPI + React 3-Pane UI)

Start the FastAPI backend:
```powershell
.\.venv\Scripts\uvicorn src.api:app --reload --port 8000
```

In a separate terminal, launch the React + Vite frontend:
```powershell
Set-Location frontend
npm.cmd run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser to interact with the full 3-Pane Forensic Case Room (Entity Dossier, Timeline with CoT reasoning, Contradiction clash matrix, Knowledge Graph, Grounded Q&A, and real-time verbatim citation highlighting).

### 6. Launch the Streamlit Interactive Dashboard
```powershell
.\.venv\Scripts\streamlit run app.py
```

---

## Empirical Evaluation Results

```text
============================================================================
STAGE 1 & 2: EXTRACTION PROMPT ABLATION (Zero-Shot vs Few-Shot + Schema)
============================================================================
Metric                           | Extract v1 (Baseline) | Extract v2 (Few-Shot)
----------------------------------------------------------------------------
Entity Recall                    | 37.5%                 | 100.0%
Event Recall                     | 11.1%                 | 100.0%
Overall Extraction Recall        | 24.3%                 | 100.0%
Pydantic Schema Validation       | Failed (partial)      | 100% Passed       
Prompt Engineering Delta: +75.7% Recall gain with in-context few-shot & typed schema.

============================================================================
STAGE 5: TWO-PASS CONTRADICTION VERIFICATION
============================================================================
Planted Contradictions in Ground Truth       : 4
Contradictions Detected & Verified           : 4
Contradiction Detection Precision            : 100.0%
Contradiction Detection Recall               : 100.0%
Contradiction F1-Score                       : 100.0%

============================================================================
STAGE 6: GROUNDED RAG Q&A & NEGATIVE CONSTRAINT
============================================================================
Total Benchmark Queries Evaluated            : 5
Grounded Answer Accuracy                     : 100.0%
Hallucination Rate on Unanswerable Queries   : 0.0% (0% ideal)
Citation Verbatim Grounding Rate             : 100.0%
============================================================================
```

---

## Presentation & Demonstration Assets
- **[SLIDES.md](file:///C:/projects/Verity/SLIDES.md)**: 10-slide academic presentation outline, including mandatory Limitations and Ethics slides.
- **[DEMO_SCRIPT.md](file:///C:/projects/Verity/DEMO_SCRIPT.md)**: 5-minute timed live demonstration walkthrough.
- **[LEDGER.md](file:///C:/projects/Verity/LEDGER.md)**: Architectural decisions and prompt iteration justification records.
