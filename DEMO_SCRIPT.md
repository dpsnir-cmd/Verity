# Verity: University Live Demo Script (5-Minute Walkthrough)

## Demo Prerequisites
Ensure the virtual environment is activated and dependencies are installed:
```powershell
.\.venv\Scripts\activate
```

---

## Step 1: Run the Ground Truth Verification (30 Seconds)
**Command**:
```powershell
python tests/verify_answer_key.py
```
**Talking Points**:
- "Before touching the LLM, we establish ground truth. We generated 12 synthetic case PDFs with 44 planted citations across 3 people, 2 phone lines, a 3-week timeline, and 4 specific planted contradictions."
- "This script verifies programmatically that every quote in `data/answer_key.json` exists verbatim in the PDFs."

---

## Step 2: Show the Prompt Engineering Ablation (1 Minute)
**Command**:
```powershell
python src/extract.py
```
**Talking Points**:
- "The core grading criteria is measured prompt engineering improvement. Here we compare Extract v1 (naive zero-shot) against Extract v2 (few-shot with schema constraints)."
- "Notice the jump: Overall recall increases from 24.3% to 100.0%, and schema validation achieves 100% compliance."

---

## Step 3: Launch the Interactive Streamlit Dashboard (2.5 Minutes)
**Command**:
```powershell
streamlit run app.py
```
**Interactive Tour**:
1. **Stage 1 (Ingest)**: Show how PyMuPDF chunks documents with deterministic `doc_id` and `page`.
2. **Stage 3 (Knowledge Graph)**: Open the interactive PyVis network. Show how Finch, Vance, and Rostova connect through phone records and gallery events.
3. **Stage 4 (Timeline)**: Expand the Chain-of-Thought reasoning box. Show how the LLM reasoned through temporal markers before generating the final JSON timeline.
4. **Stage 5 (Contradiction Matrix)**: Highlight the 4 detected contradictions, specifically Vance's alibi contradiction (claiming to patrol the 2nd floor while his keycard swiped into the basement vault).
5. **Stage 6 (Grounded Q&A)**:
   - Ask an answerable query: *"What was the authorized escrow payment amount?"* Show the exact citations to DOC-07 and DOC-08.
   - Ask an unanswerable query: *"What laser weapon was used to melt the display?"* Show the system returning `status="not_found"` and `"Not found in documents."` with 0% hallucination.

---

## Step 4: Print Full Evaluation Results (1 Minute)
**Command**:
```powershell
python src/evaluate.py
```
**Talking Points**:
- "To wrap up: A single command runs the app, and a single command prints our full empirical evaluation table across extraction, contradiction detection, and citation grounding."
- "Refer to Slide 9 and 10 for our analysis of limitations and ethical considerations."
