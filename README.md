# Verity

> **Verity**: Upload case documents, ask questions in plain language, and get answers with entities, a chronological timeline, detected contradictions, and verifiable citations for every claim.

A 7-day academic project showcasing the quality, justification, and measured improvement of prompt engineering techniques across a multi-stage intelligence pipeline.

---

## Pipeline Overview

1. **Ingest**: Plain code PDF parsing into text chunks with `doc_id` and `page`.
2. **Extract**: Schema-constrained entity and event extraction using few-shot prompt engineering.
3. **Link**: Entity-relationship graph construction with NetworkX/PyVis using task decomposition.
4. **Timeline**: Chronological event ordering with Chain-of-Thought (separating reasoning from JSON output).
5. **Contradictions**: Two-pass self-consistency & verification (Pass 1 candidate detection, Pass 2 independent verification).
6. **Q&A**: Grounded question answering (RAG + strict citation grounding + unanswerable detection).
7. **Evaluate**: Automated benchmark comparing prompt versions against ground truth (`data/answer_key.json`).

---

## Directory Structure

```text
verity/
  .agents/rules/ and .agents/workflows/
  LEDGER.md  CHANGELOG.md  README.md  requirements.txt  .env.example  .gitignore
  data/raw/              synthetic PDFs (The Blackwood Heist)
  data/answer_key.json   ground truth entities, events, contradictions
  src/config.py          system configuration & constants
  src/schemas.py         frozen Pydantic v2 schemas
  src/llm.py             single LLM API wrapper
  src/prompts/           versioned prompt templates (extract_v1.py, etc.)
  src/ingest.py          PDF chunking and text ingestion
  src/extract.py         entity and event extraction
  src/graph.py           knowledge graph builder
  src/timeline.py        chronological timeline synthesis
  src/contradict.py      two-pass contradiction detection
  src/qa.py              grounded retrieval and question answering
  src/evaluate.py        precision, recall, and F1 evaluation
  tests/                 smoke tests and contract verification
  app.py                 Streamlit user interface
```

---

## Getting Started

1. **Setup Virtual Environment & Install Dependencies**:
   ```bash
   python -m venv .venv
   .venv\Scripts\activate   # Windows
   pip install -r requirements.txt
   ```

2. **Configure Environment**:
   ```bash
   copy .env.example .env
   # Set your GEMINI_API_KEY in .env
   ```

3. **Verify Dataset Ground Truth**:
   ```bash
   python tests/verify_answer_key.py
   ```
