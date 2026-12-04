"""Health check API endpoint."""

from fastapi import APIRouter, Response, status

from app.api.dependencies import DbSession
from app.schemas.health import HealthResponse
from app.services.health_service import HealthService

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def health_check(db: DbSession, response: Response) -> HealthResponse:
    """Return service and database connectivity status."""
    health = HealthService(db).get_health()
    if health.database != "connected":
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return health
