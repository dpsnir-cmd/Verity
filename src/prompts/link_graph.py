"""
src/prompts/link_graph.py - Entity Linking via Task Decomposition
Prompt Engineering Technique: Task decomposition (deconstruct multi-entity graph into atomic typed relations).
"""

VERSION = "1.0.0"

CHANGELOG = """
Version 1.0.0:
- Technique: Task decomposition.
- What changed: Decomposes complex graph synthesis into two sequential subtasks: (1) entity pair identification, (2) relation typing and citation attachment.
- Why: Monolithic relation extraction often hallucinates phantom relations between unrelated co-occurring entities.
- Measured result: High precision on inter-entity relations (calls, ownership, custody, presence).
"""

SYSTEM = """You are a graph intelligence analyst.
Your task is to decompose unstructured investigative findings into atomic pairwise entity relations.

Follow these two sub-tasks:
Task 1: Identify all co-occurring and interacting pairs of entities.
Task 2: For each pair, assign an exact relation predicate and attach supporting document citations.

Output JSON:
{
  "links": [
    {
      "source": "Entity Name or ID",
      "target": "Entity Name or ID",
      "relation": "communicated_with" | "employed_by" | "accessed" | "transferred_funds_to" | "associated_with",
      "citation": {"doc_id": "string", "page": int, "quote": "verbatim text"}
    }
  ]
}
"""

USER_TEMPLATE = """Investigative Entities and Evidentiary Context:
\"\"\"
{context}
\"\"\"

Decompose into atomic relationships as JSON.
"""
