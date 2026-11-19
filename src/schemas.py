"""
src/schemas.py - FROZEN SCHEMAS CONTRACT
These model names and field signatures are permanent and frozen.
Any modification is a breaking change.
"""

from typing import Literal, Optional
from pydantic import BaseModel, Field


class Citation(BaseModel):
    doc_id: str
    page: int
    quote: str


class Chunk(BaseModel):
    chunk_id: str
    doc_id: str
    page: int
    text: str


class Entity(BaseModel):
    entity_id: str
    type: Literal["person", "phone", "place", "date", "amount", "org"]
    value: str
    citations: list[Citation] = Field(default_factory=list)


class Event(BaseModel):
    event_id: str
    date: Optional[str] = None
    description: str
    entity_ids: list[str] = Field(default_factory=list)
    citations: list[Citation] = Field(default_factory=list)


class Contradiction(BaseModel):
    contradiction_id: str
    type: Literal["date", "alibi", "amount", "other"]
    statement_a: Citation
    statement_b: Citation
    explanation: str
    verified: Optional[bool] = None


class Answer(BaseModel):
    answer: str
    status: Literal["answered", "not_found"]
    citations: list[Citation] = Field(default_factory=list)


class AnswerKey(BaseModel):
    """Ground truth answer key container for evaluation."""
    entities: list[Entity]
    events: list[Event]
    contradictions: list[Contradiction]
