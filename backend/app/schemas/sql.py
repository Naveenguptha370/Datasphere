"""Pydantic schemas for read-only SQL Workspace execution."""

from typing import Any

from pydantic import BaseModel, Field


class SqlExecuteRequest(BaseModel):
    """SQL query payload submitted by the authenticated user."""

    query: str = Field(min_length=1, max_length=4000)


class SqlExecuteResponse(BaseModel):
    """Tabular result returned by a read-only SQL query."""

    columns: list[str]
    rows: list[dict[str, Any]]
    row_count: int
    execution_ms: float
    truncated: bool
