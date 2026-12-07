# DataSphere

### Transform Data. Discover Intelligence.

DataSphere is a modular Enterprise Data Intelligence and AI Analytics Platform designed to simplify data management, data engineering, analytics, and machine learning workflows.
Built with **React + TypeScript + Vite** on the frontend and **Python + FastAPI + SQLAlchemy 2.x** on the backend.
The application currently uses **SQLite** for persistent relational storage, providing a simple, zero-configuration local development experience.

## Sprint 1 Capabilities
- **Enterprise Lavender + White Design System:** Consistent CSS design tokens, collapsible multi-section sidebar, header breadcrumbs, global module search, workspace selector, modals, tables, skeletons, and error boundaries.
- **Authentication & Route Protection:** User registration, login, secure password hashing, JWT bearer access tokens, `/api/v1/auth/me` verification, and protected React routes.
- **Live SQLite-Backed Dashboard:**
  - KPI cards: Total Datasets, Active Pipelines, ML Models, and Data Processed.
  - Historical data-processing chart using Apache ECharts.
  - Pipeline execution activity list.
  - Searchable and status-filterable Recent Datasets table.
  - Quick actions and Workspace Recent Activity feed.
  - Meaningful empty states when the database has no records.
  - Development-only demo data initialization using `scripts/seed_dev.py`.
- **Alembic Schema Migrations:** Versioned database migrations for users, datasets, pipelines, pipeline runs, ML models, and workspace activities.
- **Modular Backend Architecture:** Organized API routes, database models, schemas, services, repositories, and configuration.

---

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React 18 | UI development |
| TypeScript | Type safety |
| Vite | Development and build tooling |
| Tailwind CSS | Styling |
| Lucide React | Icons |
| React Router | Navigation |
| TanStack Query | API data management |
| Zustand | State management |
| React Hook Form | Form management |
| Zod | Validation |
| Apache ECharts | Interactive charts |
| React Flow | Visual workflow foundation |
| Vitest | Frontend testing |
| React Testing Library | Component testing |
| ESLint | Code quality |

### Backend

| Technology | Purpose |
|---|---|
| Python 3.12 | Backend language |
| FastAPI | REST API framework |
| Uvicorn | ASGI server |
| SQLAlchemy 2.x | ORM |
| Pydantic v2 | Data validation |
| Pydantic Settings | Configuration |
| Alembic | Database migrations |
| bcrypt | Password hashing |
| PyJWT | Authentication tokens |
| Pytest | Backend testing |
| HTTPX | API testing |
| Ruff | Python linting |

### Database

**Current database: SQLite**

- Zero-configuration local database.
- No separate database server required.
- SQLAlchemy 2.x integration.
- Alembic migration support.
- Local persistent storage.

Default database location:

`backend/datasphere_dev.db`

**Future database support:** PostgreSQL can be configured as an alternative when required for production deployment and larger-scale workloads. PostgreSQL is not required for the current Sprint 1 setup.

---

## Architecture Overview

See [`docs/architecture/overview.md`](docs/architecture/overview.md) for the layered architecture, database schema, and Sprint 2+ expansion roadmap.

Current architecture:

```text
DataSphere
│
├── frontend/
│   ├── React + TypeScript
│   ├── Vite
│   ├── Tailwind CSS
│   ├── Components
│   ├── Pages
│   ├── Features
│   └── Services
│
├── backend/
│   ├── FastAPI
│   ├── API Routes
│   ├── Models
│   ├── Schemas
│   ├── Services
│   ├── Repositories
│   └── Database
│
├── scripts/
│   ├── seed_dev.py
│   └── setup_db.ps1
│
├── docs/
│   └── architecture/
│
└── .github/
    └── workflows/
```

---

## Installation & Local Development

### Prerequisites

Install the following:

- Python 3.12+
- Node.js (LTS)
- npm
- Git
- Visual Studio Code

No Docker or PostgreSQL installation is required for the current SQLite-based setup.

### 1. Clone the Repository

```powershell
git clone YOUR_GITHUB_REPOSITORY_URL
cd DataSphere
```

### 2. Backend Setup

Create a Python virtual environment:

```powershell
python -m venv backend\.venv
```

Activate it:

```powershell
.\backend\.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, use the virtual environment's executable directly.

Install dependencies:

```powershell
python -m pip install --upgrade pip
pip install -r backend\requirements.txt
```

### 3. Frontend Setup

```powershell
cd frontend
npm install
cd ..
```

### 4. Database Initialization

DataSphere currently uses SQLite.

The database is stored locally at:

```text
backend/datasphere_dev.db
```

Initialize the database and run Alembic migrations:

```powershell
.\scripts\setup_db.ps1
```

To initialize the database and insert development demo data:

```powershell
.\scripts\setup_db.ps1 -Seed
```

Alternatively, run migrations manually:

```powershell
cd backend

.\.venv\Scripts\alembic.exe upgrade head

cd ..
```

To seed development data:

```powershell
backend\.venv\Scripts\python.exe scripts\seed_dev.py
```

**Note:** Run the seed script only in a development environment. It should not be used to populate production databases.

### 5. Environment Configuration

Copy the example environment file:

```powershell
Copy-Item backend\.env.example backend\.env
```

Example configuration:

```env
APP_ENV=development
DATABASE_URL=sqlite:///./datasphere_dev.db
SECRET_KEY=CHANGE_THIS_TO_A_RANDOM_SECRET
FRONTEND_URL=http://localhost:5173
```

Keep the actual `.env` file out of Git.

### 6. Start the Backend

Open Terminal 1:

```powershell
cd backend

.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend:

`http://localhost:8000`

Swagger API documentation:

`http://localhost:8000/docs`

### 7. Start the Frontend

Open Terminal 2:

```powershell
cd frontend

npm run dev
```

Frontend:

`http://localhost:5173`

---

## API Endpoints (v1)

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| GET | `/api/v1/health` | Public | Service and database connectivity |
| POST | `/api/v1/auth/register` | Public | Register a user |
| POST | `/api/v1/auth/login` | Public | Authenticate a user |
| GET | `/api/v1/auth/me` | Bearer | Retrieve authenticated profile |
| GET | `/api/v1/dashboard/summary` | Bearer | Retrieve dashboard KPIs and processing history |
| GET | `/api/v1/dashboard/datasets` | Bearer | Retrieve filterable datasets |
| GET | `/api/v1/dashboard/activity` | Bearer | Retrieve workspace activities |

Interactive API documentation is available through FastAPI Swagger UI at `/docs`.

---

## Testing & Quality Checks

### Backend

```powershell
cd backend

.\.venv\Scripts\pytest.exe -v

.\.venv\Scripts\ruff.exe check app tests
```

### Frontend

```powershell
cd frontend

npm run typecheck

npm run lint

npm test

npm run build
```

---

## Project Roadmap

| Phase | Planned Features |
|---|---|
| Sprint 1 | Foundation, authentication, dashboard, SQLite integration |
| Sprint 2 | Data ingestion and dataset management |
| Sprint 3 | Data profiling and data cleaning |
| Sprint 4 | ETL engine and visual pipeline builder |
| Sprint 5 | SQL workspace and analytics |
| Sprint 6 | Interactive dashboard and reporting |
| Sprint 7 | Machine learning workbench |
| Sprint 8 | Model registry and monitoring |
| Sprint 9 | AI-powered analytics assistant |
| Sprint 10 | Enterprise security, scalability and deployment |

---

## Engineering Goals

Long-term repository development targets:

- 500,000+ meaningful source lines of code.
- 100+ genuine merged pull requests.
- 200+ meaningful Git commits.
- 24 functional modules.
- Comprehensive automated testing.
- Maintainable modular architecture.
- Complete technical documentation.

These are future engineering targets, not current repository metrics.

LOC will be measured using a documented policy that excludes generated files, dependencies, vendored libraries and duplicated code.

---

## Development Principles

- Modular architecture.
- Clean and maintainable code.
- Reusable frontend components.
- Secure authentication.
- Database migration management.
- Automated testing.
- Meaningful Git commits.
- Issue-driven development.
- Code review through pull requests.
- Clear technical documentation.

---

## License

Specify the project's chosen open-source license before public release.

---

## DataSphere

**Transform Data. Discover Intelligence.**

Building an intelligent platform for modern data engineering, analytics, and machine learning.
