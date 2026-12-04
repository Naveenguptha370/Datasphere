# ADR-011: Read-Only SQL Guardrails and Query Timeout Enforcement

- **Status:** Accepted
- **Domain:** sql
- **Applies To:** DataSphere Platform

## Context
DataSphere requires clear architectural boundaries across its React + TypeScript frontend and Python + FastAPI backend.

## Decision
Adopt the **Read-Only SQL Guardrails and Query Timeout Enforcement** standard across all Sprint 1 and Sprint 2+ modules.

## Consequences
- Consistent developer ergonomics and maintainability.
- Enforced via CI checks (`ruff`, `pytest`, `tsc`, `eslint`, `vitest`).
