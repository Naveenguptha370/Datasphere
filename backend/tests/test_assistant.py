"""Integration tests for the /api/v1/assistant/query endpoint."""

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import Dataset, MLModel


def _auth_headers(client: TestClient) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "email": "assistant.user@datasphere.io",
            "full_name": "Kavya Rao",
            "password": "Password123!",
            "workspace_name": "Intelligence Core",
        },
    )
    assert res.status_code == 201
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_assistant_requires_auth(client: TestClient) -> None:
    res = client.post("/api/v1/assistant/query", json={"message": "hi"})
    assert res.status_code == 401


def test_assistant_handles_greetings_project_and_live_metadata(
    client: TestClient,
    db_session: Session,
) -> None:
    headers = _auth_headers(client)
    db_session.add(
        Dataset(
            name="orders_gold",
            source="Warehouse",
            format="parquet",
            record_count=250_000,
            size_bytes=50_000_000,
            status="error",
        )
    )
    db_session.add(
        MLModel(
            name="Churn Detector",
            algorithm="XGBoost",
            version="v2.0.0",
            status="production",
            accuracy=0.935,
        )
    )
    db_session.commit()

    greet = client.post("/api/v1/assistant/query", json={"message": "hi"}, headers=headers)
    assert greet.status_code == 200
    assert greet.json()["intent"] == "greeting"
    assert "Kavya" in greet.json()["reply"]

    proj = client.post(
        "/api/v1/assistant/query",
        json={"message": "explain what is this project means"},
        headers=headers,
    )
    assert proj.status_code == 200
    assert proj.json()["intent"] == "project_overview"
    assert "DataSphere" in proj.json()["reply"]

    ack = client.post(
        "/api/v1/assistant/query",
        json={"message": "good"},
        headers=headers,
    )
    assert ack.status_code == 200
    assert ack.json()["intent"] == "acknowledgment"
    assert "I searched your live workspace" not in ack.json()["reply"]

    dataset_hit = client.post(
        "/api/v1/assistant/query",
        json={"message": "tell me about orders_gold"},
        headers=headers,
    )
    assert dataset_hit.status_code == 200
    assert dataset_hit.json()["intent"] == "dataset_detail"
    assert "orders_gold" in dataset_hit.json()["reply"]

    attention = client.post(
        "/api/v1/assistant/query",
        json={"message": "Which datasets need attention?"},
        headers=headers,
    )
    assert attention.status_code == 200
    assert "orders_gold" in attention.json()["reply"]

    model_res = client.post(
        "/api/v1/assistant/query",
        json={"message": "Show top performing ML model"},
        headers=headers,
    )
    assert model_res.status_code == 200
    assert "Churn Detector" in model_res.json()["reply"]
    assert "93.5%" in model_res.json()["reply"]
