"""CSV, JSON, and JSONL ingestion parser and schema inference helpers."""

import csv
import io
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from uuid import uuid4

from fastapi import status

from app.core.config import BACKEND_DIR
from app.core.exceptions import AppException

UPLOAD_DIR = BACKEND_DIR / "uploads"
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB per upload in local development
ALLOWED_EXTENSIONS = {".csv", ".json", ".jsonl"}


@dataclass
class ParsedDatasetFile:
    """Result of parsing and inspecting an uploaded dataset file."""

    file_format: str
    record_count: int
    size_bytes: int
    columns: list[dict[str, Any]]
    preview_rows: list[dict[str, Any]]
    storage_path: str


def _infer_scalar_type(value: Any) -> str:
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "boolean"
    if isinstance(value, int):
        return "integer"
    if isinstance(value, float):
        return "float"
    text = str(value).strip()
    if text == "":
        return "null"
    lowered = text.lower()
    if lowered in ("true", "false"):
        return "boolean"
    try:
        int(text)
        return "integer"
    except ValueError:
        pass
    try:
        float(text)
        return "float"
    except ValueError:
        return "string"


def _merge_types(observed: set[str]) -> tuple[str, bool]:
    nullable = "null" in observed
    non_null = observed - {"null"}
    if not non_null:
        return "string", True
    if len(non_null) == 1:
        return next(iter(non_null)), nullable
    if non_null == {"integer", "float"}:
        return "float", nullable
    return "string", nullable


def _infer_columns_from_rows(
    fieldnames: list[str],
    rows: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    sample = rows[:200]
    inferred: list[dict[str, Any]] = []
    for col in fieldnames:
        observed = {_infer_scalar_type(row.get(col)) for row in sample}
        dtype, nullable = _merge_types(observed)
        inferred.append({"name": col, "dtype": dtype, "nullable": nullable})
    return inferred


def parse_and_store_upload(filename: str, raw_bytes: bytes) -> ParsedDatasetFile:
    """Validate, parse, infer schema, and persist an uploaded CSV/JSON/JSONL file."""
    if not filename:
        raise AppException(
            message="Uploaded file must have a valid filename.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="invalid_filename",
        )

    suffix = Path(filename).suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise AppException(
            message=f"Unsupported file type '{suffix}'. Allowed formats: CSV, JSON, JSONL.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="unsupported_file_type",
        )

    size_bytes = len(raw_bytes)
    if size_bytes == 0:
        raise AppException(
            message="Uploaded file is empty.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="empty_file",
        )
    if size_bytes > MAX_UPLOAD_BYTES:
        raise AppException(
            message="File exceeds the 10 MB Sprint 2 upload limit.",
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            code="file_too_large",
        )

    try:
        text_content = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise AppException(
            message="Uploaded file must be UTF-8 encoded.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="invalid_encoding",
        ) from exc

    rows: list[dict[str, Any]] = []
    fieldnames: list[str] = []

    if suffix == ".csv":
        reader = csv.DictReader(io.StringIO(text_content))
        if not reader.fieldnames:
            raise AppException(
                message="CSV file must contain a header row.",
                status_code=status.HTTP_400_BAD_REQUEST,
                code="invalid_csv",
            )
        fieldnames = [str(f).strip() for f in reader.fieldnames if f is not None]
        for row in reader:
            rows.append({k.strip(): v for k, v in row.items() if k is not None})
        file_format = "csv"

    elif suffix == ".json":
        try:
            parsed = json.loads(text_content)
        except json.JSONDecodeError as exc:
            raise AppException(
                message=f"Invalid JSON payload: {exc.msg}",
                status_code=status.HTTP_400_BAD_REQUEST,
                code="invalid_json",
            ) from exc
        if not isinstance(parsed, list) or not all(isinstance(r, dict) for r in parsed):
            raise AppException(
                message="JSON upload must be a JSON array of objects.",
                status_code=status.HTTP_400_BAD_REQUEST,
                code="invalid_json_shape",
            )
        rows = parsed
        seen_keys: dict[str, None] = {}
        for r in rows[:100]:
            for key in r:
                seen_keys.setdefault(str(key), None)
        fieldnames = list(seen_keys.keys())
        file_format = "json"

    else:  # .jsonl
        for line_no, line in enumerate(text_content.splitlines(), start=1):
            stripped = line.strip()
            if not stripped:
                continue
            try:
                obj = json.loads(stripped)
            except json.JSONDecodeError as exc:
                raise AppException(
                    message=f"Invalid JSONL on line {line_no}: {exc.msg}",
                    status_code=status.HTTP_400_BAD_REQUEST,
                    code="invalid_jsonl",
                ) from exc
            if not isinstance(obj, dict):
                raise AppException(
                    message=f"JSONL line {line_no} must be a JSON object.",
                    status_code=status.HTTP_400_BAD_REQUEST,
                    code="invalid_jsonl_shape",
                )
            rows.append(obj)
        seen_keys = {}
        for r in rows[:100]:
            for key in r:
                seen_keys.setdefault(str(key), None)
        fieldnames = list(seen_keys.keys())
        file_format = "jsonl"

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    stored_filename = f"{uuid4().hex}{suffix}"
    target_path = UPLOAD_DIR / stored_filename
    target_path.write_bytes(raw_bytes)

    columns = _infer_columns_from_rows(fieldnames, rows)
    return ParsedDatasetFile(
        file_format=file_format,
        record_count=len(rows),
        size_bytes=size_bytes,
        columns=columns,
        preview_rows=rows[:10],
        storage_path=str(target_path.relative_to(BACKEND_DIR)),
    )


def load_preview_rows(
    storage_path: str | None,
    file_format: str,
    limit: int = 10,
) -> list[dict[str, Any]]:
    """Read up to `limit` sample rows from a stored uploaded dataset file."""
    if not storage_path:
        return []
    candidate = (BACKEND_DIR / storage_path).resolve()
    try:
        candidate.relative_to(UPLOAD_DIR.resolve())
    except ValueError:
        return []
    if not candidate.is_file():
        return []

    text_content = candidate.read_text(encoding="utf-8-sig", errors="replace")
    if file_format == "csv":
        reader = csv.DictReader(io.StringIO(text_content))
        preview: list[dict[str, Any]] = []
        for idx, row in enumerate(reader):
            if idx >= limit:
                break
            preview.append(dict(row))
        return preview
    if file_format == "json":
        try:
            data = json.loads(text_content)
            return data[:limit] if isinstance(data, list) else []
        except json.JSONDecodeError:
            return []
    if file_format == "jsonl":
        out: list[dict[str, Any]] = []
        for line in text_content.splitlines():
            if not line.strip():
                continue
            try:
                out.append(json.loads(line))
            except json.JSONDecodeError:
                continue
            if len(out) >= limit:
                break
        return out
    return []


def remove_stored_file(storage_path: str | None) -> None:
    """Safely delete an uploaded dataset file when a dataset is deleted."""
    if not storage_path:
        return
    candidate = (BACKEND_DIR / storage_path).resolve()
    try:
        candidate.relative_to(UPLOAD_DIR.resolve())
    except ValueError:
        return
    if candidate.is_file():
        candidate.unlink(missing_ok=True)
