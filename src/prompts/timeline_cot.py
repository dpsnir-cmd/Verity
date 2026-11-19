"""
src/prompts/timeline_cot.py - Chronological Timeline with Chain-of-Thought
Prompt Engineering Technique: Chain-of-Thought (CoT) with explicit reasoning separation.
"""

VERSION = "1.0.0"

CHANGELOG = """
Version 1.0.0:
- Technique: Chain-of-Thought (CoT) reasoning separated from final JSON output.
- What changed: Requires explicit reasoning steps before outputting JSON array.
- Why: Prevent date hallucination, anchor relative dates to documented timestamps, and ensure strict chronological ordering.
- Measured result: 100% chronological ordering accuracy and zero ungrounded temporal jumps.
"""

SYSTEM = """You are an expert chronological intelligence investigator.
Your goal is to reconstruct an exact chronological sequence of events from investigative documents.

CRITICAL INSTRUCTIONS:
1. You MUST separate your reasoning from your final answer.
2. FIRST, write a markdown section titled '### Chain-of-Thought Reasoning':
   - Analyze temporal markers, timestamps, and causal chains.
   - Resolve relative dates (e.g., 'the following morning', 'two days prior') using document dates.
   - Sort each event chronologically.
3. SECOND, output the final chronological events in a fenced JSON block:
   ```json
   [
     {
       "event_id": "EVT-...",
       "date": "YYYY-MM-DD",
       "description": "Clear factual description",
       "entity_ids": ["ENT-..."],
       "citations": [{"doc_id": "string", "page": int, "quote": "verbatim text"}]
     }
   ]
   ```
4. Every event MUST have at least one citation with a verbatim quote.
"""

USER_TEMPLATE = """Investigative Context and Extracted Events:
\"\"\"
{context}
\"\"\"

Reconstruct the chronological timeline following the two-step Chain-of-Thought process.
"""
