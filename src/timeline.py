"""
src/timeline.py - Chronological Timeline Synthesis with Chain-of-Thought
Executes Stage 4 of the Verity pipeline.
Separates Chain-of-Thought reasoning from the structured JSON timeline output.
"""

from pathlib import Path
import json
import re
import sys
from typing import List, Tuple

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.schemas import Event
from src.llm import call_llm
from src.ingest import ingest_all
from src.prompts import timeline_cot


def extract_cot_and_json(llm_output: str) -> Tuple[str, List[Event]]:
    """
    Extracts the Chain-of-Thought reasoning block and parses the subsequent JSON block.
    """
    cot_reasoning = ""
    json_str = ""

    # Check for markdown reasoning header
    if "### Chain-of-Thought Reasoning" in llm_output or "### Reasoning" in llm_output:
        parts = re.split(r"```json", llm_output, maxsplit=1)
        cot_reasoning = parts[0].strip()
        if len(parts) > 1:
            json_str = parts[1].split("```")[0].strip()
    elif "```json" in llm_output:
        parts = llm_output.split("```json")
        cot_reasoning = parts[0].strip()
        json_str = parts[1].split("```")[0].strip()
    else:
        json_str = llm_output.strip()

    events: List[Event] = []
    if json_str:
        try:
            data = json.loads(json_str)
            if isinstance(data, list):
                for item in data:
                    events.append(Event.model_validate(item))
            elif isinstance(data, dict) and "events" in data:
                for item in data["events"]:
                    events.append(Event.model_validate(item))
        except Exception as err:
            print(f"Warning: Failed to parse timeline JSON: {err}")

    # Chronologically sort events
    events.sort(key=lambda ev: ev.date or "9999-99-99")
    return cot_reasoning, events


def build_timeline() -> Tuple[str, List[Event]]:
    """Ingests documents, synthesizes chronological timeline using CoT prompt."""
    chunks = ingest_all()
    # Provide concise summary of document chunks as context
    doc_snippets = []
    seen_docs = set()
    for chunk in chunks:
        if chunk.doc_id not in seen_docs:
            seen_docs.add(chunk.doc_id)
            doc_snippets.append(f"[{chunk.doc_id} Page {chunk.page}]\n{chunk.text[:250]}...")

    context = "\n\n".join(doc_snippets)
    user_prompt = timeline_cot.USER_TEMPLATE.format(context=context)

    raw_response = call_llm(
        system=timeline_cot.SYSTEM,
        user=user_prompt,
        json_mode=False
    )

    reasoning, events = extract_cot_and_json(raw_response)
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
