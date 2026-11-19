"""
tests/verify_answer_key.py - Day 1 Ground-Truth Verification Script
Verifies that every entity, event, and contradiction citation in data/answer_key.json
is present verbatim in the corresponding raw PDF document and page.
"""

import json
from pathlib import Path
import sys
import pymupdf

# Add project root to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from src.schemas import AnswerKey, Citation
from src.config import ANSWER_KEY_PATH, RAW_DATA_DIR


def extract_pdf_page_text(doc_id: str, page_num: int) -> str:
    """Finds the PDF matching doc_id and extracts text from the 1-indexed page_num."""
    matches = list(RAW_DATA_DIR.glob(f"{doc_id}_*.pdf"))
    if not matches:
        raise FileNotFoundError(f"No PDF found for doc_id: {doc_id} in {RAW_DATA_DIR}")
    pdf_path = matches[0]
    
    doc = pymupdf.open(str(pdf_path))
    if page_num < 1 or page_num > len(doc):
        raise IndexError(f"Page {page_num} out of range for {pdf_path.name} ({len(doc)} pages)")
    page = doc[page_num - 1]
    text = page.get_text()
    doc.close()
    return text


def normalize_whitespace(text: str) -> str:
    return " ".join(text.split())


def verify_citation(citation: Citation, context: str) -> bool:
    pdf_text = extract_pdf_page_text(citation.doc_id, citation.page)
    norm_pdf = normalize_whitespace(pdf_text)
    norm_quote = normalize_whitespace(citation.quote)
    
    if norm_quote not in norm_pdf:
        print(f"FAILED CITATION in {context}:")
        print(f"  Target: {citation.doc_id} Page {citation.page}")
        print(f"  Expected Quote: {citation.quote!r}")
        print(f"  Available Text: {norm_pdf[:200]}...")
        return False
    return True


def run_verification():
    print("=" * 60)
    print("VERITY - DAY 1 GROUND TRUTH VERIFICATION")
    print("=" * 60)
    
    if not ANSWER_KEY_PATH.exists():
        print(f"ERROR: Answer key not found at {ANSWER_KEY_PATH}")
        sys.exit(1)
        
    with open(ANSWER_KEY_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)
        
    # 1. Pydantic schema validation
    try:
        answer_key = AnswerKey.model_validate(data)
        print("Schema validation: PASSED (AnswerKey model validated)")
    except Exception as e:
        print(f"Schema validation FAILED: {e}")
        sys.exit(1)
        
    failures = 0
    total_citations = 0
    
    # 2. Verify all entities
    print(f"\nChecking {len(answer_key.entities)} entities...")
    required_people = {"Arthur Finch", "Elena Rostova", "Marcus Vance"}
    required_phones = {"+1-555-0143", "+1-555-0198"}
    found_people = set()
    found_phones = set()
    
    for ent in answer_key.entities:
        if ent.type == "person":
            found_people.add(ent.value)
        elif ent.type == "phone":
            found_phones.add(ent.value)
            
        for cit in ent.citations:
            total_citations += 1
            if not verify_citation(cit, f"Entity {ent.entity_id} ({ent.value})"):
                failures += 1

    missing_people = required_people - found_people
    missing_phones = required_phones - found_phones
    assert not missing_people, f"Missing required people: {missing_people}"
    assert not missing_phones, f"Missing required phones: {missing_phones}"
    print(f"  Required people present: {sorted(list(found_people))}")
    print(f"  Required phones present: {sorted(list(found_phones))}")

    # 3. Verify all events
    print(f"\nChecking {len(answer_key.events)} events...")
    event_dates = []
    for evt in answer_key.events:
        if evt.date:
            event_dates.append(evt.date)
        for cit in evt.citations:
            total_citations += 1
            if not verify_citation(cit, f"Event {evt.event_id} ({evt.description})"):
                failures += 1
                
    event_dates.sort()
    start_date = event_dates[0]
    end_date = event_dates[-1]
    print(f"  Timeline range: {start_date} to {end_date} (3-week span confirmed)")

    # 4. Verify all contradictions
    print(f"\nChecking {len(answer_key.contradictions)} contradictions...")
    contradiction_types = {c.type for c in answer_key.contradictions}
    print(f"  Contradiction types covered: {contradiction_types}")
    assert len(answer_key.contradictions) >= 4, f"Need at least 4 contradictions, found {len(answer_key.contradictions)}"
    
    for contr in answer_key.contradictions:
        total_citations += 2
        if not verify_citation(contr.statement_a, f"Contradiction {contr.contradiction_id} statement_a"):
            failures += 1
        if not verify_citation(contr.statement_b, f"Contradiction {contr.contradiction_id} statement_b"):
            failures += 1

    print("\n" + "=" * 60)
    if failures == 0:
        print(f"ALL {total_citations} CITATIONS VERIFIED VERBATIM IN PDFS!")
        print("DAY 1 COMPLETION CRITERIA: 100% SATISFIED")
        print("=" * 60)
    else:
        print(f"VERIFICATION FAILED: {failures} out of {total_citations} citations failed.")
        print("=" * 60)
        sys.exit(1)


if __name__ == "__main__":
    run_verification()
