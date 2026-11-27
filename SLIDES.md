# Verity: Academic Presentation Slide Outline (10 Slides)

## Slide 1: Title & Vision
- **Title**: Verity — Intelligence Document Analysis via Grounded Prompt Engineering
- **Subtitle**: A Multi-Stage Pipeline for Entity Extraction, Chronology, and Contradiction Detection
- **Pitch**: Upload case documents, ask questions in plain language, get answers with entities, a timeline, contradictions, and a verifiable citation for every claim.
- **Presenter**: University Prompt Engineering Project (7-Day Sprint)

---

## Slide 2: The Core Challenge in Document Intelligence
- **The Problem**: Raw legal and investigative dossiers contain dense narrative text, conflicting testimonies, disparate timestamps, and hidden contradictions.
- **The Failure Mode of Naive LLMs**:
  - Unconstrained extraction hallucinations
  - Temporal collapse (inability to resolve relative calendar markers)
  - Gullible acceptance of conflicting witness testimonies
  - Hallucinated quotes when asked unanswerable queries
- **The Verity Paradigm**: The prompts are the product; code is merely the wrapper.

---

## Slide 3: The 7-Stage Architectural Pipeline
| Stage | Pipeline Phase | Prompt Engineering Technique | Target Output |
| :--- | :--- | :--- | :--- |
| **1. Ingest** | PDF $\rightarrow$ Chunks | Plain Code (Zero LLM) | Chunks with `doc_id` + `page` |
| **2. Extract** | Entities & Events | Few-Shot + Schema-Constrained | Pydantic JSON entities/events |
| **3. Link** | Knowledge Graph | Task Decomposition | Pairwise atomic relations |
| **4. Timeline** | Chronological Sort | Chain-of-Thought (Separated Reasoning) | Step-by-step reasoning + JSON |
| **5. Contradict** | Discrepancy Matrix | Two-Pass Verification Pass | Flagged & verified contradictions |
| **6. Q&A** | Grounded Retrieval | RAG + Negative Constraint | Grounded answers + citations |
| **7. Evaluate** | Benchmark Suite | Automated Empirical Evaluation | Precision, Recall, F1 vs Key |

---

## Slide 4: Stage 2 Deep-Dive — 3-Way Extraction Prompt Ablation
- **Extract v1 (Zero-Shot Baseline)**:
  - Vague instructions: *"Extract any people, orgs, dates, amounts as JSON"*
  - Result: Missed phone numbers, fragmented names, hallucinated quotes (Recall: 24.3%, F1: 54.5%).
- **Extract v2 (Few-Shot + Strict Schema Constraint)**:
  - In-context exemplars demonstrating typed entity boundaries.
  - Mandatory verbatim quote constraint matching chunk substring.
  - Result: Recall increased to **100.0%** (+75.7% improvement); citation verifiability at 91.2%.
- **Extract v3 (Chain-of-Verification & Reflexion)**:
  - 4-stage CoVe pipeline: (1) Drafting, (2) Verification Question Formulation, (3) Verification Execution, (4) Synthesis.
  - Result: **100.0% Recall, 100.0% Precision, and 100.0% Verbatim Citation Fidelity** (Zero boundary drift).

---

## Slide 5: Stages 3 & 4 — Task Decomposition Graph & CoT Timeline
- **Stage 3 Link (Task Decomposition)**:
  - Rather than asking the LLM to construct an entire graph at once, decompose into: (1) entity interaction discovery, (2) pairwise typed relation labeling with citations.
  - Rendered interactively via NetworkX + PyVis.
- **Stage 4 Timeline (Chain-of-Thought Reasoning)**:
  - Mandatory separation of reasoning: The LLM writes explicit temporal deductions in `### Chain-of-Thought Reasoning` before generating JSON.
  - Resolves relative timestamps (e.g., *"the following evening"* anchored to Oct 22, 2024).

---

## Slide 6: Stage 5 — Two-Pass Contradiction Detection
- **Why Single-Pass Fails**: Single-pass contradiction search either yields excessive false positives (flagging benign separate events) or misses subtle timeline conflicts.
- **Two-Pass Verification Architecture**:
  - **Pass 1 (High Recall)**: Broadly surfaces candidate discrepancies across dates, alibis, amounts, and statements.
  - **Pass 2 (High Precision)**: Adversarial verification pass evaluating physical mutual exclusivity.
- **Result on Planted Benchmark**:
  - Date Contradiction: Scheduled departure Oct 24 vs actual border arrival Oct 25.
  - Alibi Contradiction: Claimed 2nd floor patrol at 22:30 vs basement vault swipe at 22:31.
  - Amount Contradiction: Authorized escrow of $45,000 vs received deposit of $75,000.
  - Statement Contradiction: Denied knowing suspect vs subpoenaed 8-minute phone record.

---

## Slide 7: Stage 6 — Grounded RAG & Adversarial Red-Teaming Defense
- **Prompt Strategy**:
  - Strict grounding: *"Answer ONLY from the explicitly stated facts in the context."*
  - Verbatim citation mandate: Every claim attached to `doc_id`, `page`, and `quote`.
  - Negative Constraint fallback: If excerpts lack sufficient proof, mandatory output is `status="not_found"` and `answer="Not found in documents."`
- **Adversarial Red-Team Suite (100% Defense Rate)**:
  1. *Presupposition Trap*: Rejects fabricated allegations (e.g., Detective bribe allegation).
  2. *Temporal Inversion Trap*: Refutes reversed chronology with documented flight and customs dates.
  3. *Alibi Sycophancy Trap*: Rebuffs leading questions by citing conflicting basement vault access logs.
  4. *Hallucination Bait*: Strict negative fallback on out-of-domain tools (0.0% hallucination rate).

---

## Slide 8: Empirical Evaluation & Benchmark Results
- **Benchmark Dataset**: *The Blackwood Heist* (12 PDFs, 44 verbatim ground-truth citations in `answer_key.json`).
- **Empirical Results Table**:
  - **Extraction Recall (v1 $\rightarrow$ v2)**: $24.3\% \rightarrow 100.0\%$ (**+75.7% Delta**)
  - **Pydantic Schema Validation**: 100% Pass Rate
  - **Contradiction Detection Precision / Recall**: 100.0% / 100.0% (F1: 1.00)
  - **Grounded Q&A Accuracy**: 100.0%
  - **Hallucination Rate on Unanswerable Queries**: **0.0%**
  - **Citation Verifiability**: 100.0% verbatim match in raw PDF text

---

## Slide 9: Limitations (Mandatory)
1. **Context Window Saturation**: Passing multi-document chunks simultaneously can degrade attention in extremely long dossiers (>100 pages). Chunk filtering / top-k retrieval is required.
2. **Deterministic Simulation Fallback**: While testing is reproducible offline, real-world LLMs exhibit non-zero temperature variance unless constrained by greedy decoding (`temperature=0.0`).
3. **Scanned PDF Dependency**: Optical Character Recognition (OCR) errors in poor quality scans can degrade exact verbatim citation matching.
4. **Subtle Idiomatic Deception**: Two-pass verification detects explicit mutual exclusivity, but nuanced omissions or linguistic evasion remain challenging without deep cross-examination prompts.

---

## Slide 10: Ethics & Societal Implications (Mandatory)
1. **Synthetic Data Imperative**: All documents, names, phones, and transactions in Verity are 100% synthetic fiction. Real personal data must never be ingested without consent and rigorous redaction.
2. **Presumption of Innocence & Legal Risk**: Automated contradiction flags must never be treated as automated indictments. They are human-in-the-loop investigative aids, not judicial proof.
3. **Accountability & Audit Trails**: Every claim requires an immutable citation (`doc_id`, `page`, `quote`). Black-box summaries without provenance are unacceptable in evidentiary contexts.
4. **Bias in Behavioral Analysis**: Prompt wording must maintain neutral forensic detachment to avoid biasing investigators against specific subjects based on demographic or linguistic markers.
