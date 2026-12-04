# ADR-015: Metadata-Grounded AI Assistant Query Context

- **Status:** Accepted
- **Domain:** assistant
- **Applies To:** DataSphere Platform

## Context
DataSphere requires clear architectural boundaries across its React + TypeScript frontend and Python + FastAPI backend.

## Decision
Adopt the **Metadata-Grounded AI Assistant Query Context** standard across all Sprint 1 and Sprint 2+ modules.

## Consequences
- Consistent developer ergonomics and maintainability.
- Enforced via CI checks (`ruff`, `pytest`, `tsc`, `eslint`, `vitest`).
