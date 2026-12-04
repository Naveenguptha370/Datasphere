"""Pydantic schemas for the AI Metadata Assistant endpoint."""

from typing import Literal

from pydantic import BaseModel, Field


class AssistantTurn(BaseModel):
    """Single historical turn passed for conversational context."""

    role: Literal["user", "assistant"]
    text: str = Field(max_length=2000)


class AssistantQueryRequest(BaseModel):
    """Natural-language question submitted to the DataSphere Assistant."""

    message: str = Field(min_length=1, max_length=2000)
    history: list[AssistantTurn] = Field(default_factory=list, max_length=12)


class AssistantQueryResponse(BaseModel):
    """Structured response grounded in live workspace metadata."""

    intent: str
    reply: str
    suggestions: list[str]
