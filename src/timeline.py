"""
src/timeline.py - Chronological Timeline Synthesis with Chain-of-Thought
Executes Stage 4 of the Verity pipeline.
Separates Chain-of-Thought reasoning from the structured JSON timeline output.
"""

from pathlib import Path
import json
import re
import sys
from typing import List, Tuple, Optional

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.schemas import Chunk, Event
from src.llm import call_llm
from src.ingest import ingest_all
from src.extract import sample_representative_chunks
from src.prompts import timeline_cot


def extract_cot_and_json(llm_output: str) -> Tuple[str, List[Event]]:
    """
    Extracts the Chain-of-Thought reasoning block and parses the subsequent JSON block.
    """
    if not llm_output or not llm_output.strip():
        print("[Stage 4 Timeline] Warning: Empty LLM response received.")
        return "", []

    cot_reasoning = ""
    json_str = ""

    # Check for markdown reasoning header or JSON code fence
    if "```json" in llm_output:
        parts = llm_output.split("```json", 1)
        cot_reasoning = parts[0].strip()
        json_str = parts[1].split("```")[0].strip()
    elif "```" in llm_output:
        parts = llm_output.split("```", 1)
        cot_reasoning = parts[0].strip()
        json_str = parts[1].split("```")[0].strip()
    elif "### Chain-of-Thought Reasoning" in llm_output or "### Reasoning" in llm_output:
        # Fallback when model outputs reasoning followed by raw JSON without code fences
        json_match = re.search(r"(\[\s*\{[\s\S]*\}\s*\]|\{\s*\"events\"\s*:[\s\S]*\})", llm_output)
        if json_match:
            cot_reasoning = llm_output[:json_match.start()].strip()
            json_str = json_match.group(1).strip()
        else:
            cot_reasoning = llm_output.strip()
            json_str = ""
    else:
        json_str = llm_output.strip()

    events: List[Event] = []
    if json_str:
        try:
            data = json.loads(json_str)
            items = data if isinstance(data, list) else data.get("events", []) if isinstance(data, dict) else []
            for item in items:
                try:
                    events.append(Event.model_validate(item))
                except Exception as val_err:
                    print(f"[Stage 4 Timeline] Warning: Skipping invalid Event {item!r}: {val_err}")
        except Exception as err:
            print(f"[Stage 4 Timeline] Warning: Failed to parse timeline JSON: {err}. Snippet: {json_str[:200]!r}")
    else:
        print(f"[Stage 4 Timeline] Warning: No JSON block found in timeline LLM output. Raw snippet: {llm_output[:200]!r}")

    # Chronologically sort events
    events.sort(key=lambda ev: ev.date or "9999-99-99")
    return cot_reasoning, events


def build_timeline(chunks: Optional[List[Chunk]] = None) -> Tuple[str, List[Event]]:
    """Ingests documents, synthesizes chronological timeline using CoT prompt."""
    if chunks is None:
        chunks = ingest_all()

    sampled = sample_representative_chunks(chunks, max_chars=20000, max_chunks_per_doc=10)
    print(f"[Stage 4 Timeline] Starting: total_chunks={len(chunks)}, sampled_chunks={len(sampled)}")

    doc_snippets = [f"[{c.doc_id} Page {c.page}]\n{c.text}" for c in sampled]
    context = "\n\n".join(doc_snippets)
    user_prompt = timeline_cot.USER_TEMPLATE.format(context=context)

    raw_response = call_llm(
        system=timeline_cot.SYSTEM,
        user=user_prompt,
        json_mode=False
    )

    reasoning, events = extract_cot_and_json(raw_response)
    print(f"[Stage 4 Timeline] Completed: events={len(events)}, cot_chars={len(reasoning)}")
    return reasoning, events


def print_timeline(reasoning: str, events: List[Event]):
    print("=" * 70)
    print("VERITY: CHRONOLOGICAL TIMELINE (Stage 4 - Chain-of-Thought)")
    print("=" * 70)
    if reasoning:
        print(f"\n{reasoning}\n")
        print("-" * 70)

    print(f"Synthesized {len(events)} Chronologically Ordered Events:\n")
    for idx, ev in enumerate(events, 1):
        print(f"{idx:02d}. [{ev.date or 'UNKNOWN DATE'}] {ev.description}")
        for cit in ev.citations:
            print(f"     Citation: [{cit.doc_id} p.{cit.page}] \"{cit.quote}\"")
        print()
    print("=" * 70)


if __name__ == "__main__":
    reasoning, events = build_timeline()
    print_timeline(reasoning, events)
