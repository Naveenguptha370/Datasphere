# ADR-003: JWT Bearer Tokens and Bcrypt Password Hashing Standard

- **Status:** Accepted
- **Domain:** security
- **Applies To:** DataSphere Platform

## Context
DataSphere requires clear architectural boundaries across its React + TypeScript frontend and Python + FastAPI backend.

## Decision
Adopt the **JWT Bearer Tokens and Bcrypt Password Hashing Standard** standard across all Sprint 1 and Sprint 2+ modules.

## Consequences
- Consistent developer ergonomics and maintainability.
- Enforced via CI checks (`ruff`, `pytest`, `tsc`, `eslint`, `vitest`).
