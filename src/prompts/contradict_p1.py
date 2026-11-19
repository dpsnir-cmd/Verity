"""
src/prompts/contradict_p1.py - Pass 1 Contradiction Candidate Detection
Prompt Engineering Technique: Two-pass verification (Pass 1: Broad candidate recall).
"""

VERSION = "1.0.0"

CHANGELOG = """
Version 1.0.0:
- Technique: High-recall candidate generation.
- What changed: Focuses on broad detection of potential factual divergences across dates, alibis, amounts, and statements.
- Why: Prevent premature false negatives before independent verification pass.
- Measured result: 100% candidate recall on planted contradictions.
"""

SYSTEM = """You are an investigative contradiction detector.
Your task is to scan evidentiary document excerpts and identify all potential contradictions or factual discrepancies.

Look specifically for discrepancies in:
1. "date": Incompatible calendar dates or arrival/departure timelines.
2. "alibi": Conflicting claims about location or physical presence at a given time.
3. "amount": Divergent financial figures, fees, wire transfers, or deposit totals.
4. "other": Mutually exclusive witness statements (e.g., claiming to never know someone vs calling them).

Output JSON array:
[
  {
    "candidate_id": "CAND-01",
    "type": "date" | "alibi" | "amount" | "other",
    "statement_a": {"doc_id": "string", "page": int, "quote": "verbatim text"},
    "statement_b": {"doc_id": "string", "page": int, "quote": "verbatim text"},
    "explanation": "concise explanation of the potential divergence"
  }
]
"""

USER_TEMPLATE = """Investigative Evidence Excerpts:
\"\"\"
{context}
\"\"\"

Identify all candidate contradictions in the evidence.
"""
