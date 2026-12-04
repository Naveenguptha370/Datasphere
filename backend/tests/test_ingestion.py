"""Integration tests for Sprint 2 Data Sources CRUD and Dataset File Upload APIs."""

from fastapi.testclient import TestClient

from app.modules.ingestion.file_parser import remove_stored_file


def _auth_headers(client: TestClient) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "email": "ingestion@datasphere.io",
            "full_name": "Arjun Mehta",
            "password": "Password123!",
        },
    )
    assert res.status_code == 201
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_data_source_create_test_list_and_delete(client: TestClient) -> None:
    headers = _auth_headers(client)

    create_res = client.post(
        "/api/v1/sources",
        headers=headers,
        json={
            "name": "Analytics Replica",
            "connector_type": "postgresql",
            "host": "replica.internal",
            "port": 5432,
            "database_name": "analytics",
            "sync_mode": "incremental",
        },
    )
    assert create_res.status_code == 201
    source_id = create_res.json()["id"]
    assert create_res.json()["status"] == "configured"

    test_res = client.post(f"/api/v1/sources/{source_id}/test", headers=headers)
    assert test_res.status_code == 200
    assert test_res.json()["status"] == "connected"

    list_res = client.get("/api/v1/sources", headers=headers)
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1

    del_res = client.delete(f"/api/v1/sources/{source_id}", headers=headers)
    assert del_res.status_code == 204
    assert client.get("/api/v1/sources", headers=headers).json()["total"] == 0


def test_data_source_incomplete_config_reports_error_on_test(client: TestClient) -> None:
    headers = _auth_headers(client)

    res = client.post(
        "/api/v1/sources",
        headers=headers,
        json={
            "name": "Missing S3 Bucket",
            "connector_type": "s3",
            "sync_mode": "batch",
        },
    )
    assert res.status_code == 201
    source_id = res.json()["id"]

    test_res = client.post(f"/api/v1/sources/{source_id}/test", headers=headers)
    assert test_res.status_code == 200
    assert test_res.json()["status"] == "error"


def test_dataset_csv_upload_schema_inference_update_and_delete(client: TestClient) -> None:
    headers = _auth_headers(client)
    csv_bytes = (
        b"order_id,amount,is_paid,region\n"
        b"101,49.95,true,APAC\n"
        b"102,120.00,false,EMEA\n"
        b"103,15.5,true,NA\n"
    )

    upload_res = client.post(
        "/api/v1/datasets/upload",
        headers=headers,
        files={"file": ("orders.csv", csv_bytes, "text/csv")},
        data={"name": "orders_q4", "description": "Q4 sample orders"},
    )
    assert upload_res.status_code == 201
    body = upload_res.json()
    dataset_id = body["id"]
    assert body["name"] == "orders_q4"
    assert body["format"] == "csv"
    assert body["record_count"] == 3
    assert len(body["preview_rows"]) == 3

    col_types = {col["name"]: col["dtype"] for col in body["columns"]}
    assert col_types == {
        "order_id": "integer",
        "amount": "float",
        "is_paid": "boolean",
        "region": "string",
    }

    # Detail fetch returns schema and sample rows
    detail_res = client.get(f"/api/v1/datasets/{dataset_id}", headers=headers)
    assert detail_res.status_code == 200
    assert len(detail_res.json()["columns"]) == 4

    # Update status
    patch_res = client.patch(
        f"/api/v1/datasets/{dataset_id}",
        headers=headers,
        json={"status": "archived", "description": "Archived Q4 orders"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "archived"

    # Delete removes dataset and cleans stored file
    del_res = client.delete(f"/api/v1/datasets/{dataset_id}", headers=headers)
    assert del_res.status_code == 204
    assert client.get(f"/api/v1/datasets/{dataset_id}", headers=headers).status_code == 404
    remove_stored_file(None)


def test_dataset_upload_rejects_unsupported_extension(client: TestClient) -> None:
    headers = _auth_headers(client)
    res = client.post(
        "/api/v1/datasets/upload",
        headers=headers,
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
    )
    assert res.status_code == 400
    assert res.json()["error"]["code"] == "unsupported_file_type"
