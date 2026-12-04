"""Integration tests for the /api/v1/health endpoint."""

from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session


def test_health_endpoint_healthy(client: TestClient) -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "healthy"
    assert body["database"] == "connected"
    assert body["database_engine"] in ("SQLite", "PostgreSQL")
    assert body["database_error"] is None
    assert "timestamp" in body


def test_health_endpoint_degraded_when_database_fails(
    client: TestClient,
    db_session: Session,
    monkeypatch,
) -> None:
    def failing_execute(*args, **kwargs):
        raise OperationalError("SELECT 1", {}, Exception("connection refused"))

    monkeypatch.setattr(db_session, "execute", failing_execute)

    response = client.get("/api/v1/health")
    assert response.status_code == 503
    body = response.json()
    assert body["status"] == "degraded"
    assert body["database"] == "disconnected"
    assert body["database_error"] == "Database connection failed"
