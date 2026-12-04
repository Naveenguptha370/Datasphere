"""Safe read-only SQL execution service restricted to catalog tables."""

import re
import time
from datetime import datetime
from typing import Any
from uuid import UUID

from fastapi import status
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.exceptions import AppException

ALLOWED_TABLES = frozenset(
    {
        "datasets",
        "pipelines",
        "pipeline_runs",
        "ml_models",
        "workspace_activities",
    }
)

BLOCKED_IDENTIFIERS = frozenset(
    {
        "users",
        "alembic_version",
        "sqlite_master",
        "sqlite_temp_master",
        "sqlite_schema",
        "pg_catalog",
        "information_schema",
    }
)

FORBIDDEN_KEYWORDS_RE = re.compile(
    r"\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|TRUNCATE|ATTACH|DETACH|"
    r"PRAGMA|VACUUM|GRANT|REVOKE|EXEC|EXECUTE|CALL|COPY)\b",
    re.IGNORECASE,
)

CTE_NAME_RE = re.compile(r"\b(?:WITH|,)\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+AS\s*\(", re.IGNORECASE)
TABLE_REF_RE = re.compile(r"\b(?:FROM|JOIN)\s+([a-zA-Z_][a-zA-Z0-9_.]*)", re.IGNORECASE)

MAX_ROWS = 100


def _serialize_cell(value: Any) -> Any:
    if isinstance(value, UUID):
        return str(value)
    if isinstance(value, datetime):
        return value.isoformat()
    return value


class SqlService:
    """Validates and executes read-only SELECT queries against allowlisted tables."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def execute_readonly(self, raw_query: str) -> dict[str, Any]:
        """Validate SQL safety rules and execute read-only query capped at MAX_ROWS."""
        sql = raw_query.strip()
        if sql.endswith(";"):
            sql = sql[:-1].strip()

        if not sql:
            raise AppException(
                message="SQL query cannot be empty.",
                status_code=status.HTTP_400_BAD_REQUEST,
                code="empty_query",
            )

        if ";" in sql or "--" in sql or "/*" in sql or "*/" in sql:
            raise AppException(
                message="Multiple SQL statements and comments are not permitted.",
                status_code=status.HTTP_400_BAD_REQUEST,
                code="unsafe_sql",
            )

        if not re.match(r"^(SELECT|WITH)\b", sql, re.IGNORECASE):
            raise AppException(
                message="Only read-only SELECT or WITH queries are permitted in SQL Workspace.",
                status_code=status.HTTP_400_BAD_REQUEST,
                code="readonly_only",
            )

        forbidden = FORBIDDEN_KEYWORDS_RE.search(sql)
        if forbidden:
            raise AppException(
                message=f"Keyword '{forbidden.group(1).upper()}' is not permitted.",
                status_code=status.HTTP_400_BAD_REQUEST,
                code="forbidden_keyword",
            )

        cte_names = {name.lower() for name in CTE_NAME_RE.findall(sql)}
        lowered_words = set(re.findall(r"\b[a-zA-Z_][a-zA-Z0-9_]*\b", sql.lower()))
        blocked_hits = lowered_words & BLOCKED_IDENTIFIERS
        if blocked_hits:
            raise AppException(
                message="Access to restricted or system tables is not permitted.",
                status_code=status.HTTP_400_BAD_REQUEST,
                code="restricted_table",
            )

        referenced_tables = [ref.lower() for ref in TABLE_REF_RE.findall(sql)]
        if not referenced_tables:
            raise AppException(
                message="Query must reference one of: " + ", ".join(sorted(ALLOWED_TABLES)),
                status_code=status.HTTP_400_BAD_REQUEST,
                code="missing_table",
            )

        for ref in referenced_tables:
            table_name = ref.split(".")[-1]
            if table_name not in ALLOWED_TABLES and table_name not in cte_names:
                raise AppException(
                    message=(
                        f"Table '{ref}' is not queryable. Allowed tables: "
                        + ", ".join(sorted(ALLOWED_TABLES))
                    ),
                    status_code=status.HTTP_400_BAD_REQUEST,
                    code="unknown_table",
                )

        started = time.perf_counter()
        try:
            result = self.db.execute(text(sql))
            columns = list(result.keys())
            fetched = result.fetchmany(MAX_ROWS + 1)
        except SQLAlchemyError as exc:
            detail = exc._message() if hasattr(exc, "_message") else str(exc)
            raise AppException(
                message=f"SQL execution error: {detail}",
                status_code=status.HTTP_400_BAD_REQUEST,
                code="sql_execution_error",
            ) from exc

        elapsed_ms = round((time.perf_counter() - started) * 1000, 2)
        truncated = len(fetched) > MAX_ROWS
        capped_rows = fetched[:MAX_ROWS]

        serialized_rows = [
            {col: _serialize_cell(val) for col, val in zip(columns, row, strict=False)}
            for row in capped_rows
        ]

        return {
            "columns": columns,
            "rows": serialized_rows,
            "row_count": len(serialized_rows),
            "execution_ms": elapsed_ms,
            "truncated": truncated,
        }
