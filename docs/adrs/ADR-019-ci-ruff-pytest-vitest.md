# ADR-019: Unified CI Quality Gate (Ruff, Pytest, ESLint, Vitest)

- **Status:** Accepted
- **Domain:** ci
- **Applies To:** DataSphere Platform

## Context
DataSphere requires clear architectural boundaries across its React + TypeScript frontend and Python + FastAPI backend.

## Decision
Adopt the **Unified CI Quality Gate (Ruff, Pytest, ESLint, Vitest)** standard across all Sprint 1 and Sprint 2+ modules.

## Consequences
- Consistent developer ergonomics and maintainability.
- Enforced via CI checks (`ruff`, `pytest`, `tsc`, `eslint`, `vitest`).
