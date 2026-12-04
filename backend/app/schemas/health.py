"""Health check response schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Structured health payload reporting service and database readiness."""

    status: Literal["healthy", "degraded"]
    service: str
    version: str
    environment: str
    database: Literal["connected", "disconnected"]
    database_engine: str
    database_error: str | None = None
    timestamp: datetime
