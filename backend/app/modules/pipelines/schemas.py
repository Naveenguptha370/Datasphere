"""Pydantic schemas for Pipeline Builder and Pipeline Runs endpoints."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

PipelineStatus = Literal["active", "paused", "draft"]


class PipelineCreateRequest(BaseModel):
    """Payload to create a new ETL/ELT pipeline."""

    name: str = Field(min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=1000)
    schedule: str = Field(default="manual", min_length=2, max_length=80)
    status: PipelineStatus = "active"


class PipelineExecuteRequest(BaseModel):
    """Optional dataset binding when triggering an immediate pipeline run."""

    dataset_id: UUID | None = None


class PipelineExecuteResponse(BaseModel):
    """Result of executing a pipeline run."""

    run_id: UUID
    pipeline_id: UUID
    pipeline_name: str
    status: str
    records_processed: int
    bytes_processed: int
    duration_seconds: int
    started_at: datetime
    completed_at: datetime
