"""Health service checking application and PostgreSQL readiness."""

from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import check_database_connection
from app.schemas.health import HealthResponse


class HealthService:
    """Service that produces health status reports."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_health(self) -> HealthResponse:
        """Check database connectivity and construct HealthResponse."""
        settings = get_settings()
        is_connected, db_error = check_database_connection(self.db)
        engine_name = "SQLite" if settings.database_url.startswith("sqlite") else "PostgreSQL"
        return HealthResponse(
            status="healthy" if is_connected else "degraded",
            service=settings.app_name,
            version=settings.app_version,
            environment=settings.app_env,
            database="connected" if is_connected else "disconnected",
            database_engine=engine_name,
            database_error=db_error,
            timestamp=datetime.now(UTC),
        )
