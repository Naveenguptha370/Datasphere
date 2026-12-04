"""Integration tests for Dashboard API endpoints with empty and populated states."""

from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import Dataset, MLModel, Pipeline, PipelineRun, WorkspaceActivity


def _register_and_get_headers(client: TestClient) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "email": "analyst@datasphere.io",
            "full_name": "Rohan Verma",
            "password": "Password123!",
        },
    )
    assert res.status_code == 201
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_dashboard_requires_authentication(client: TestClient) -> None:
    assert client.get("/api/v1/dashboard/summary").status_code == 401
    assert client.get("/api/v1/dashboard/datasets").status_code == 401
    assert client.get("/api/v1/dashboard/activity").status_code == 401


def test_dashboard_empty_database_returns_zero_metrics(client: TestClient) -> None:
    headers = _register_and_get_headers(client)

    summary_res = client.get("/api/v1/dashboard/summary", headers=headers)
    assert summary_res.status_code == 200
    summary = summary_res.json()
    assert summary["kpis"] == {
        "total_datasets": 0,
        "active_pipelines": 0,
        "ml_models": 0,
        "data_processed_gb": 0.0,
        "total_records_processed": 0,
        "has_demo_data": False,
    }
    assert summary["processing_history"] == []
    assert summary["pipeline_activity"] == []

    datasets_res = client.get("/api/v1/dashboard/datasets", headers=headers)
    assert datasets_res.status_code == 200
    assert datasets_res.json() == {"items": [], "total": 0}


def test_dashboard_returns_live_aggregated_database_records(
    client: TestClient,
    db_session: Session,
) -> None:
    headers = _register_and_get_headers(client)
    now = datetime.now(UTC)

    ds1 = Dataset(
        name="orders_silver",
        source="PostgreSQL",
        format="parquet",
        record_count=125_000,
        size_bytes=512_000_000,
        status="validated",
        is_demo=False,
    )
    ds2 = Dataset(
        name="events_bronze",
        source="Kafka",
        format="jsonl",
        record_count=450_000,
        size_bytes=1_024_000_000,
        status="active",
        is_demo=False,
    )
    pipeline = Pipeline(name="Orders Daily ETL", schedule="0 1 * * *", status="active")
    db_session.add_all([ds1, ds2, pipeline])
    db_session.flush()

    run = PipelineRun(
        pipeline_id=pipeline.id,
        status="succeeded",
        records_processed=300_000,
        bytes_processed=2 * (1024**3),
        duration_seconds=95,
        started_at=now - timedelta(hours=1),
        completed_at=now,
    )
    model = MLModel(
        name="LTV Predictor",
        algorithm="XGBoost",
        version="v1.0.0",
        status="production",
        accuracy=0.91,
    )
    activity = WorkspaceActivity(
        action="Pipeline succeeded",
        resource_type="pipeline",
        resource_name="Orders Daily ETL",
        actor_name="Rohan Verma",
        status="success",
        created_at=now,
    )
    db_session.add_all([run, model, activity])
    db_session.commit()

    summary_res = client.get("/api/v1/dashboard/summary", headers=headers)
    assert summary_res.status_code == 200
    summary = summary_res.json()
    assert summary["kpis"]["total_datasets"] == 2
    assert summary["kpis"]["active_pipelines"] == 1
    assert summary["kpis"]["ml_models"] == 1
    assert summary["kpis"]["data_processed_gb"] == 2.0
    assert summary["kpis"]["total_records_processed"] == 300_000
    assert len(summary["processing_history"]) == 1
    assert summary["pipeline_activity"][0]["pipeline_name"] == "Orders Daily ETL"

    filtered_ds = client.get(
        "/api/v1/dashboard/datasets",
        params={"search": "orders", "status": "validated"},
        headers=headers,
    )
    assert filtered_ds.status_code == 200
    assert filtered_ds.json()["total"] == 1
    assert filtered_ds.json()["items"][0]["name"] == "orders_silver"

    activity_res = client.get("/api/v1/dashboard/activity", headers=headers)
    assert activity_res.status_code == 200
    # Registration creates 1 activity + 1 seeded above = 2
    assert activity_res.json()["total"] == 2

    pipelines_res = client.get("/api/v1/dashboard/pipelines", headers=headers)
    assert pipelines_res.status_code == 200
    assert pipelines_res.json()["total"] == 1
    assert pipelines_res.json()["items"][0]["name"] == "Orders Daily ETL"

    models_res = client.get("/api/v1/dashboard/models", headers=headers)
    assert models_res.status_code == 200
    assert models_res.json()["total"] == 1
    assert models_res.json()["items"][0]["name"] == "LTV Predictor"

    sql_res = client.post(
        "/api/v1/sql/execute",
        json={
            "query": (
                "SELECT name, source, record_count FROM datasets ORDER BY record_count DESC"
            )
        },
        headers=headers,
    )
    assert sql_res.status_code == 200
    sql_body = sql_res.json()
    assert sql_body["columns"] == ["name", "source", "record_count"]
    assert sql_body["row_count"] == 2
    assert sql_body["rows"][0]["name"] == "events_bronze"

    # Protected users table and write queries must be rejected
    blocked_users = client.post(
        "/api/v1/sql/execute",
        json={"query": "SELECT email FROM users"},
        headers=headers,
    )
    assert blocked_users.status_code == 400

    blocked_drop = client.post(
        "/api/v1/sql/execute",
        json={"query": "DROP TABLE datasets"},
        headers=headers,
    )
    assert blocked_drop.status_code == 400
