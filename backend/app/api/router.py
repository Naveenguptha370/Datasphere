"""Top-level API router aggregating versioned endpoints."""

from fastapi import APIRouter

from app.api.v1 import (
    assistant,
    auth,
    dashboard,
    datasets,
    health,
    ml,
    pipelines,
    quality,
    sources,
    sql,
)

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(dashboard.router)
api_router.include_router(datasets.router)
api_router.include_router(sources.router)
api_router.include_router(quality.router)
api_router.include_router(pipelines.router)
api_router.include_router(ml.router)
api_router.include_router(sql.router)
api_router.include_router(assistant.router)
