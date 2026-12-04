# DataSphere Architecture Overview

## Layered System Design

DataSphere follows a modular, layered architecture separating presentation, API transport, domain services, data access repositories, and PostgreSQL persistence.

```
[ React + TypeScript + Vite SPA ]
        |  HTTPS / JSON + Bearer JWT
        v
[ FastAPI (/api/v1) + Pydantic Schemas ]
        |  Dependency Injection (CurrentUser, DbSession)
        v
[ Domain Services (AuthService, DashboardService, HealthService) ]
        |
        v
[ Repositories (UserRepository, DatasetRepository, DashboardRepository) ]
        |  SQLAlchemy 2.x ORM
        v
[ PostgreSQL 18 (Alembic Managed Schema) ]
```

## Backend Structure

- `app/core/`: Runtime Pydantic settings, structured JSON logging, SQLAlchemy engine/session lifecycle, bcrypt/JWT utilities, and centralized exception handlers.
- `app/models/`: SQLAlchemy 2.x declarative models (`User`, `Dataset`, `Pipeline`, `PipelineRun`, `MLModel`, `WorkspaceActivity`).
- `app/schemas/`: Request and response contracts ensuring strict validation and zero leakage of sensitive fields such as `hashed_password`.
- `app/repositories/`: Parameterized database queries isolated from HTTP concerns.
- `app/services/`: Business orchestration, authentication workflows, and dashboard aggregations.
- `app/api/v1/`: Versioned REST endpoints (`/health`, `/auth/*`, `/dashboard/*`).
- `app/modules/`: Dedicated extension namespace for Sprint 2+ domain engines (Connectors, Profiling, Quality, Visual ETL, SQL Workspace, ML Workbench).

## Frontend Structure

- `src/styles/tokens.css` & `tailwind.config.ts`: Lavender + White enterprise design token system (`#8B70D6`, `#F8F7FC`, `#FFFFFF`, `#EAE6F2`, `#292438`, `#817B91`).
- `src/components/ui/`: Reusable accessible UI primitives (`Button`, `Card`, `Badge`, `Input`, `Dropdown`, `Modal`, `DataTable`, `Skeleton`, `EmptyState`, `Toaster`, `ErrorBoundary`, `EChart`).
- `src/components/layout/`: Application shell (`Sidebar`, `Header`, `PageHeader`, `AppShell`).
- `src/features/`: Feature-sliced modules (`auth`, `dashboard`, `workspace`).
- `src/stores/`: Zustand client stores (`authStore` for JWT/session persistence, `uiStore` for sidebar/workspace/toast state).

## Database & Migration Strategy

- All schema changes are managed exclusively through Alembic migrations under `backend/migrations/versions/`.
- Demo records seeded via `scripts/seed_dev.py` carry `is_demo=True` and are restricted to `APP_ENV=development` so empty-state behavior and real user data remain transparent.
