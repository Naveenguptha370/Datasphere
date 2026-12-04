# ADR-010: Structured JSON Logging and Correlation IDs

- **Status:** Accepted
- **Domain:** observability
- **Applies To:** DataSphere Platform

## Context
DataSphere requires clear architectural boundaries across its React + TypeScript frontend and Python + FastAPI backend.

## Decision
Adopt the **Structured JSON Logging and Correlation IDs** standard across all Sprint 1 and Sprint 2+ modules.

## Consequences
- Consistent developer ergonomics and maintainability.
- Enforced via CI checks (`ruff`, `pytest`, `tsc`, `eslint`, `vitest`).
