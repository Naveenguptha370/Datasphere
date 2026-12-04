# ADR-020: Frontend Error Boundaries and Standardized API Error Envelopes

- **Status:** Accepted
- **Domain:** frontend
- **Applies To:** DataSphere Platform

## Context
DataSphere requires clear architectural boundaries across its React + TypeScript frontend and Python + FastAPI backend.

## Decision
Adopt the **Frontend Error Boundaries and Standardized API Error Envelopes** standard across all Sprint 1 and Sprint 2+ modules.

## Consequences
- Consistent developer ergonomics and maintainability.
- Enforced via CI checks (`ruff`, `pytest`, `tsc`, `eslint`, `vitest`).
