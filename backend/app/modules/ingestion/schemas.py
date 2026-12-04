"""Pydantic schemas for Data Sources, Dataset CRUD, and File Uploads."""

from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

ConnectorType = Literal[
    "postgresql",
    "mysql",
    "s3",
    "kafka",
    "snowflake",
    "csv_upload",
]
SyncMode = Literal["batch", "incremental", "streaming"]
DatasetStatus = Literal["active", "validated", "processing", "error", "archived"]


class DataSourceCreateRequest(BaseModel):
    """Payload to register a new Data Source connector."""

    name: str = Field(min_length=2, max_length=140)
    connector_type: ConnectorType
    host: str | None = Field(default=None, max_length=255)
    port: int | None = Field(default=None, ge=1, le=65535)
    database_name: str | None = Field(default=None, max_length=120)
    bucket_or_topic: str | None = Field(default=None, max_length=255)
    sync_mode: SyncMode = "batch"


class DataSourceResponse(BaseModel):
    """Public representation of a configured Data Source."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    connector_type: str
    host: str | None
    port: int | None
    database_name: str | None
    bucket_or_topic: str | None
    sync_mode: str
    status: str
    last_tested_at: datetime | None
    is_demo: bool
    created_at: datetime
    updated_at: datetime


class DataSourceListResponse(BaseModel):
    """List response for configured Data Sources."""

    items: list[DataSourceResponse]
    total: int


class DataSourceTestResponse(BaseModel):
    """Result of validating a Data Source configuration."""

    id: UUID
    status: str
    message: str
    tested_at: datetime


class DatasetColumnSchema(BaseModel):
    """Inferred column metadata for an ingested dataset."""

    name: str
    dtype: str
    nullable: bool = True


class DatasetCreateRequest(BaseModel):
    """Manual dataset catalog registration payload."""

    name: str = Field(min_length=2, max_length=160)
    source: str = Field(min_length=2, max_length=120)
    format: str = Field(default="parquet", min_length=2, max_length=40)
    description: str | None = Field(default=None, max_length=2000)
    record_count: int = Field(default=0, ge=0)
    size_bytes: int = Field(default=0, ge=0)
    status: DatasetStatus = "active"
    data_source_id: UUID | None = None


class DatasetUpdateRequest(BaseModel):
    """Partial update payload for an existing dataset."""

    name: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    status: DatasetStatus | None = None


class DatasetDetailResponse(BaseModel):
    """Detailed dataset view including inferred columns and sample rows."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    source: str
    format: str
    description: str | None
    record_count: int
    size_bytes: int
    status: str
    data_source_id: UUID | None
    is_demo: bool
    columns: list[DatasetColumnSchema] = Field(default_factory=list)
    preview_rows: list[dict[str, Any]] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime
