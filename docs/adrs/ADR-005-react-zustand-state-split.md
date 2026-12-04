# ADR-005: Separation of Server State (TanStack Query) and UI State (Zustand)

- **Status:** Accepted
- **Domain:** frontend
- **Applies To:** DataSphere Platform

## Context
DataSphere requires clear architectural boundaries across its React + TypeScript frontend and Python + FastAPI backend.

## Decision
Adopt the **Separation of Server State (TanStack Query) and UI State (Zustand)** standard across all Sprint 1 and Sprint 2+ modules.

## Consequences
- Consistent developer ergonomics and maintainability.
- Enforced via CI checks (`ruff`, `pytest`, `tsc`, `eslint`, `vitest`).
