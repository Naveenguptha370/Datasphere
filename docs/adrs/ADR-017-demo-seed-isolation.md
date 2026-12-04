# ADR-017: Strict Development-Only Demo Data Seeding (is_demo=True)

- **Status:** Accepted
- **Domain:** database
- **Applies To:** DataSphere Platform

## Context
DataSphere requires clear architectural boundaries across its React + TypeScript frontend and Python + FastAPI backend.

## Decision
Adopt the **Strict Development-Only Demo Data Seeding (is_demo=True)** standard across all Sprint 1 and Sprint 2+ modules.

## Consequences
- Consistent developer ergonomics and maintainability.
- Enforced via CI checks (`ruff`, `pytest`, `tsc`, `eslint`, `vitest`).
