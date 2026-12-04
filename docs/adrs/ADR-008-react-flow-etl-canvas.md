# ADR-008: React Flow Visual Pipeline DAG Canvas Architecture

- **Status:** Accepted
- **Domain:** pipelines
- **Applies To:** DataSphere Platform

## Context
DataSphere requires clear architectural boundaries across its React + TypeScript frontend and Python + FastAPI backend.

## Decision
Adopt the **React Flow Visual Pipeline DAG Canvas Architecture** standard across all Sprint 1 and Sprint 2+ modules.

## Consequences
- Consistent developer ergonomics and maintainability.
- Enforced via CI checks (`ruff`, `pytest`, `tsc`, `eslint`, `vitest`).
