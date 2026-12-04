# Contributing to DataSphere

Thank you for contributing to DataSphere. Please follow these engineering standards to keep the repository clean, modular, and production-ready.

## Branching Strategy

- `main`: Always deployable, protected branch passing all CI checks.
- `feat/<issue-or-topic>`: New module features or enhancements.
- `fix/<issue-or-topic>`: Bug fixes and regressions.
- `docs/<topic>`: Documentation and architecture updates.
- `chore/<topic>`: Tooling, CI, or dependency maintenance.

## Conventional Commit Messages

All commits must follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat(dashboard): add dataset status filter query`
- `fix(auth): return 409 conflict on duplicate email`
- `docs(architecture): document sprint 2 connector contracts`
- `test(backend): add integration tests for dashboard summary`
- `ci: add ruff and vitest checks`

## Pull Request Process

1. Create a focused branch from `main`.
2. Ensure backend tests (`pytest`) and linting (`ruff check`) pass.
3. Ensure frontend TypeScript checks (`npm run typecheck`), ESLint (`npm run lint`), and Vitest (`npm test`) pass.
4. Include Alembic migrations for any SQLAlchemy model changes.
5. Update documentation when introducing new endpoints or environment variables.
6. Never commit `.env` files, database passwords, or generated build outputs.

## Code Review Guidelines

- Keep backend routes thin: delegate business logic to `services/` and SQL queries to `repositories/`.
- Keep frontend components feature-scoped and adhere strictly to the Lavender + White design tokens (no blue or dark-mode UI elements).
- Never hardcode fabricated metrics as live database outputs.
