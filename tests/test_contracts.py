"""
tests/test_contracts.py - Verifies that the frozen schemas and directory contracts are intact.
"""

from pathlib import Path
import sys
from pydantic import BaseModel

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from src import schemas


def test_frozen_schemas_exist():
    expected_classes = ["Citation", "Chunk", "Entity", "Event", "Contradiction", "Answer"]
    for cls_name in expected_classes:
        assert hasattr(schemas, cls_name), f"Missing frozen schema class: {cls_name}"
        cls = getattr(schemas, cls_name)
        assert issubclass(cls, BaseModel), f"{cls_name} must be a Pydantic BaseModel"


def test_citation_fields():
    fields = schemas.Citation.model_fields
    assert "doc_id" in fields
    assert "page" in fields
    assert "quote" in fields


def test_chunk_fields():
    fields = schemas.Chunk.model_fields
    assert "chunk_id" in fields
    assert "doc_id" in fields
    assert "page" in fields
    assert "text" in fields


def test_entity_fields():
    fields = schemas.Entity.model_fields
    assert "entity_id" in fields
    assert "type" in fields
    assert "value" in fields
    assert "citations" in fields


def test_event_fields():
    fields = schemas.Event.model_fields
    assert "event_id" in fields
    assert "date" in fields
    assert "description" in fields
    assert "entity_ids" in fields
    assert "citations" in fields


def test_contradiction_fields():
    fields = schemas.Contradiction.model_fields
    assert "contradiction_id" in fields
    assert "type" in fields
    assert "statement_a" in fields
    assert "statement_b" in fields
    assert "explanation" in fields
    assert "verified" in fields


def test_answer_fields():
    fields = schemas.Answer.model_fields
    assert "answer" in fields
    assert "status" in fields
    assert "citations" in fields


def test_directory_structure():
    required_paths = [
        PROJECT_ROOT / "LEDGER.md",
        PROJECT_ROOT / "CHANGELOG.md",
        PROJECT_ROOT / "README.md",
        PROJECT_ROOT / "requirements.txt",
        PROJECT_ROOT / ".env.example",
        PROJECT_ROOT / ".gitignore",
        PROJECT_ROOT / "data" / "raw",
        PROJECT_ROOT / "data" / "answer_key.json",
        PROJECT_ROOT / "src" / "config.py",
        PROJECT_ROOT / "src" / "schemas.py",
        PROJECT_ROOT / "src" / "prompts",
        PROJECT_ROOT / "tests",
    ]
    for path in required_paths:
        assert path.exists(), f"Required path does not exist: {path}"


if __name__ == "__main__":
    print("Running contract tests...")
    test_frozen_schemas_exist()
    test_citation_fields()
    test_chunk_fields()
    test_entity_fields()
    test_event_fields()
    test_contradiction_fields()
    test_answer_fields()
    test_directory_structure()
    print("All contract tests passed successfully!")
