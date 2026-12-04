# ADR-001: SQLite Dev Storage and PostgreSQL Production Migration Path

- **Status:** Accepted
- **Domain:** architecture
- **Applies To:** DataSphere Platform

## Context
DataSphere requires clear architectural boundaries across its React + TypeScript frontend and Python + FastAPI backend.

## Decision
Adopt the **SQLite Dev Storage and PostgreSQL Production Migration Path** standard across all Sprint 1 and Sprint 2+ modules.

## Consequences
- Consistent developer ergonomics and maintainability.
- Enforced via CI checks (`ruff`, `pytest`, `tsc`, `eslint`, `vitest`).
