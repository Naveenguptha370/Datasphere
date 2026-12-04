"""Pydantic schemas for Data Profiling and Data Cleaning endpoints."""

from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field

CleaningRuleName = Literal[
    "trim_whitespace",
    "dedupe_keys",
    "utf8_sanitize",
    "utc_timestamps",
    "drop_empty_rows",
]


class ColumnProfileStats(BaseModel):
    """Computed statistical profile for a single dataset column."""

    name: str
    dtype: str
    non_null_count: int
    null_count: int
    null_percentage: float
    distinct_count: int
    min_value: str | float | int | None = None
    max_value: str | float | int | None = None
    mean_value: float | None = None
    sample_values: list[Any] = Field(default_factory=list)


class DatasetProfileResponse(BaseModel):
    """Statistical profiling summary for a dataset."""

    dataset_id: UUID
    dataset_name: str
    record_count: int
    column_count: int
    completeness_pct: float
    profiled_from_file: bool
    columns: list[ColumnProfileStats]
    profiled_at: datetime


class DataCleanRequest(BaseModel):
    """Cleaning rules execution payload."""

    rules: list[CleaningRuleName] = Field(min_length=1)
    create_new_dataset: bool = True


class DataCleanResponse(BaseModel):
    """Outcome summary after executing cleaning rules."""

    dataset_id: UUID
    dataset_name: str
    rows_before: int
    rows_after: int
    rows_removed: int
    cells_trimmed: int
    rules_applied: list[str]
    cleaned_at: datetime
