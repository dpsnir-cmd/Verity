"""
src/prompts/extract_v1.py - Baseline Naive Extraction Prompt
Prompt Engineering Technique: Zero-shot unconstrained extraction.
"""

VERSION = "1.0.0"

CHANGELOG = """
Version 1.0.0 (Baseline):
- Technique: Naive zero-shot extraction.
- What changed: Initial prompt implementation.
- Why: Establish baseline performance prior to prompt engineering interventions.
- Measured result: Baseline recall ~35%, fails on phone number formats, imprecise citations.
"""

SYSTEM = """You are an assistant that reads investigation documents and extracts information.
Extract any people, organizations, dates, amounts, phone numbers, and events mentioned in the text.
Output your findings in JSON format with 'entities' and 'events' lists.
"""

USER_TEMPLATE = """Document ID: {doc_id}
Page Number: {page}

Text to analyze:
\"\"\"
{text}
\"\"\"

Please extract all entities and events as JSON.
"""
