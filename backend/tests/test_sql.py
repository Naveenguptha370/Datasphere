"""Integration tests for read-only /api/v1/sql/execute endpoint."""

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import Dataset


def _auth_headers(client: TestClient) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "email": "sqluser@datasphere.io",
            "full_name": "SQL Analyst",
            "password": "Password123!",
        },
    )
    assert res.status_code == 201
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_sql_execute_requires_auth(client: TestClient) -> None:
    res = client.post("/api/v1/sql/execute", json={"query": "SELECT name FROM datasets;"})
    assert res.status_code == 401


def test_sql_execute_returns_rows_for_valid_select(
    client: TestClient,
    db_session: Session,
) -> None:
    headers = _auth_headers(client)
    db_session.add(
        Dataset(
            name="sales_curated",
            source="Enterprise Warehouse",
            format="parquet",
            record_count=5000,
            size_bytes=1024000,
            status="validated",
        )
    )
    db_session.commit()

    res = client.post(
        "/api/v1/sql/execute",
        headers=headers,
        json={
            "query": (
                "SELECT name, record_count, status FROM datasets ORDER BY record_count DESC;"
            )
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["columns"] == ["name", "record_count", "status"]
    assert body["row_count"] == 1
    assert body["rows"][0]["name"] == "sales_curated"
    assert body["truncated"] is False


def test_sql_execute_blocks_unsafe_queries_and_users_table(client: TestClient) -> None:
    headers = _auth_headers(client)

    for bad_sql in [
        "SELECT email, hashed_password FROM users;",
        "DROP TABLE datasets;",
        "DELETE FROM datasets;",
        "SELECT * FROM datasets; SELECT * FROM pipelines;",
        "SELECT * FROM datasets -- comment",
    ]:
        res = client.post("/api/v1/sql/execute", headers=headers, json={"query": bad_sql})
        assert res.status_code == 400
