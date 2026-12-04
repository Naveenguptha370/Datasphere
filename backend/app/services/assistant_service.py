"""Natural-language DataSphere AI Assistant grounded in live database state."""

import re

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.user import User
from app.repositories.dashboard_repository import DashboardRepository
from app.repositories.dataset_repository import DatasetRepository
from app.schemas.assistant import AssistantQueryRequest, AssistantQueryResponse

GREETING_RE = re.compile(
    r"^\s*(hi+|hello+|hey+|hola|namaste|good\s+(morning|afternoon|evening)|yo)\b[!.?\s]*$",
    re.IGNORECASE,
)

ACK_RE = re.compile(
    r"^\s*(good|great|nice|cool|awesome|ok|okay|fine|perfect|thanks|thank\s+you|thx|got\s+it|super|"
    r"alright|sounds\s+good|helpful|bye|goodbye)\b[!.?\s]*$",
    re.IGNORECASE,
)

STOPWORDS = frozenset(
    {
        "what",
        "is",
        "the",
        "this",
        "that",
        "these",
        "those",
        "are",
        "was",
        "were",
        "be",
        "been",
        "being",
        "have",
        "has",
        "had",
        "do",
        "does",
        "did",
        "can",
        "could",
        "would",
        "should",
        "will",
        "a",
        "an",
        "and",
        "or",
        "but",
        "in",
        "on",
        "at",
        "to",
        "for",
        "of",
        "with",
        "about",
        "from",
        "by",
        "me",
        "my",
        "your",
        "our",
        "tell",
        "explain",
        "show",
        "give",
        "list",
        "find",
        "get",
        "please",
        "means",
        "mean",
        "how",
        "many",
        "much",
        "which",
        "who",
        "where",
        "when",
        "why",
        "all",
        "any",
        "some",
    }
)


def _format_compact(value: int) -> str:
    if value >= 1_000_000:
        return f"{value / 1_000_000:.2f}M"
    if value >= 1_000:
        return f"{value / 1_000:.1f}K"
    return str(value)


def _format_bytes(num_bytes: int) -> str:
    if num_bytes <= 0:
        return "0 B"
    units = ["B", "KB", "MB", "GB", "TB"]
    value = float(num_bytes)
    idx = 0
    while value >= 1024 and idx < len(units) - 1:
        value /= 1024
        idx += 1
    return f"{value:.1f} {units[idx]}"


class AssistantService:
    """Answers natural-language questions using live workspace data and platform knowledge."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.datasets = DatasetRepository(db)
        self.dashboard = DashboardRepository(db)

    def answer(
        self,
        payload: AssistantQueryRequest,
        current_user: User,
    ) -> AssistantQueryResponse:
        """Classify user intent, search live entities, and generate a natural response."""
        message = payload.message.strip()
        q = message.lower()
        tokens = [t for t in re.findall(r"[a-z0-9_]+", q) if t not in STOPWORDS and len(t) > 1]

        dataset_items, total_datasets = self.datasets.list_recent(limit=50)
        pipelines, total_pipelines = self.dashboard.list_pipelines(limit=50)
        models, total_models = self.dashboard.list_models(limit=50)
        recent_runs = self.dashboard.list_recent_pipeline_runs(limit=15)
        activities, _ = self.dashboard.list_recent_activities(limit=10)
        total_bytes, total_records = self.dashboard.sum_processing_totals()
        total_gb = round(total_bytes / (1024**3), 2)
        active_pipelines = [p for p in pipelines if p.status == "active"]

        # 1. Greetings
        if GREETING_RE.match(message):
            first_name = current_user.full_name.split()[0]
            return AssistantQueryResponse(
                intent="greeting",
                reply=(
                    f"Hi {first_name}! Welcome to your '{current_user.workspace_name}' workspace. "
                    f"Right now DataSphere is tracking {total_datasets} dataset(s), "
                    f"{len(active_pipelines)} active pipeline(s), and {total_models} ML model(s). "
                    "What would you like to explore or inspect?"
                ),
                suggestions=[
                    "Explain what this project is",
                    "Which datasets need attention?",
                    "Show top performing ML model",
                ],
            )

        # 2. Conversational acknowledgments ("good", "thanks", "ok", "nice", etc.)
        if ACK_RE.match(message):
            if any(w in q for w in ("bye", "goodbye")):
                return AssistantQueryResponse(
                    intent="farewell",
                    reply=(
                        "Glad I could help! Come back anytime when you want to inspect your data."
                    ),
                    suggestions=[
                        "Summarize workspace metrics",
                        "Show recent pipeline runs",
                    ],
                )
            if any(w in q for w in ("thank", "thx")):
                return AssistantQueryResponse(
                    intent="acknowledgment",
                    reply=(
                        "You're welcome! Let me know if you want to dig into dataset health, "
                        "pipeline throughput, model accuracy, or SQL queries."
                    ),
                    suggestions=[
                        "Which dataset has the most records?",
                        "Show recent pipeline runs",
                        "Suggest a SQL query",
                    ],
                )
            return AssistantQueryResponse(
                intent="acknowledgment",
                reply=(
                    "Great! Would you like me to check for dataset warnings, summarize pipeline "
                    "runs, compare ML model accuracies, or help write a SQL query?"
                ),
                suggestions=[
                    "Which datasets need attention?",
                    "List registered ML models",
                    "Suggest a SQL query",
                ],
            )

        # 3. Project / Platform Overview & Architecture
        if any(
            w in q
            for w in (
                "project",
                "datasphere",
                "platform",
                "what is this",
                "what does this",
                "purpose",
                "who are you",
                "what can you do",
                "capabilities",
                "features",
                "help",
            )
        ):
            return AssistantQueryResponse(
                intent="project_overview",
                reply=(
                    "DataSphere ('Transform Data. Discover Intelligence.') is an Enterprise "
                    "Data Intelligence and AI Analytics Platform designed to take raw data from "
                    "ingestion to production ML in one workspace. It covers Data Management "
                    "(Data Sources, Datasets, Profiling, Cleaning), Data Engineering (Visual "
                    "Pipeline Builder, Pipeline Runs, SQL Workspace), Analytics (Analytics Studio, "
                    "Dashboards, Reports), and Machine Learning (ML Workbench, Model Registry, "
                    f"Monitoring). Your active workspace currently holds {total_datasets} "
                    f"dataset(s), {total_pipelines} pipeline(s), and {total_models} ML model(s) "
                    f"with {total_gb:.2f} GB processed."
                ),
                suggestions=[
                    "What technology stack does it use?",
                    "Which datasets need attention?",
                    "List registered ML models",
                ],
            )

        if any(
            w in q
            for w in (
                "stack",
                "tech",
                "architecture",
                "framework",
                "backend",
                "frontend",
                "database",
                "sqlite",
                "postgres",
                "security",
                "auth",
            )
        ):
            settings = get_settings()
            db_engine = "SQLite" if settings.database_url.startswith("sqlite") else "PostgreSQL"
            return AssistantQueryResponse(
                intent="architecture_info",
                reply=(
                    "DataSphere runs a React + TypeScript + Vite frontend (styled with a Lavender "
                    "& White Tailwind design system, Apache ECharts, and React Flow) connected to "
                    "a Python FastAPI + SQLAlchemy 2.x + Alembic backend. Authentication uses "
                    "bcrypt password hashing and HS256 JWT bearer tokens. The active database "
                    f"engine right now is {db_engine} (PostgreSQL 18 supported via DATABASE_URL)."
                ),
                suggestions=[
                    "Explain what this project is",
                    "Summarize workspace metrics",
                    "Suggest a SQL query",
                ],
            )

        # 4. Follow-up context ("tell me more", "details", "its status")
        if any(p in q for p in ("tell me more", "more details", "elaborate")) and payload.history:
            last_assistant = next(
                (t.text for t in reversed(payload.history) if t.role == "assistant"),
                "",
            )
            for ds in dataset_items:
                if ds.name.lower() in last_assistant.lower():
                    return AssistantQueryResponse(
                        intent="dataset_followup",
                        reply=(
                            f"More on '{ds.name}': {ds.description or 'No description stored.'} "
                            f"Format: {ds.format.upper()}, Source: {ds.source}, Records: "
                            f"{_format_compact(ds.record_count)}, "
                            f"Size: {_format_bytes(ds.size_bytes)}, "
                            f"Status: {ds.status}."
                        ),
                        suggestions=[
                            "Which datasets need attention?",
                            "Suggest a SQL query",
                        ],
                    )

        # 5. Entity-level matching across datasets, pipelines, and ML models
        for ds in dataset_items:
            if ds.name.lower() in q or any(t in ds.name.lower() for t in tokens if len(t) >= 4):
                return AssistantQueryResponse(
                    intent="dataset_detail",
                    reply=(
                        f"Dataset '{ds.name}' comes from {ds.source} in {ds.format.upper()} "
                        f"format with {_format_compact(ds.record_count)} records "
                        f"({_format_bytes(ds.size_bytes)}). Current status: {ds.status}. "
                        f"{ds.description or ''}".strip()
                    ),
                    suggestions=[
                        "Which datasets need attention?",
                        "Which dataset has the most records?",
                        "Suggest a SQL query",
                    ],
                )

        for model in models:
            if model.name.lower() in q or model.algorithm.lower() in q:
                acc_str = (
                    f"{float(model.accuracy) * 100:.1f}%"
                    if model.accuracy is not None
                    else "unscored"
                )
                return AssistantQueryResponse(
                    intent="model_detail",
                    reply=(
                        f"Model '{model.name}' ({model.version}) uses {model.algorithm}, is in "
                        f"stage '{model.status}', and has validation accuracy {acc_str}."
                    ),
                    suggestions=[
                        "List registered ML models",
                        "Show top performing ML model",
                        "Summarize workspace metrics",
                    ],
                )

        for pipe in pipelines:
            if pipe.name.lower() in q or any(t in pipe.name.lower() for t in tokens if len(t) >= 5):
                return AssistantQueryResponse(
                    intent="pipeline_detail",
                    reply=(
                        f"Pipeline '{pipe.name}' is currently '{pipe.status}' on schedule "
                        f"'{pipe.schedule}'. {pipe.description or ''}".strip()
                    ),
                    suggestions=[
                        "Show recent pipeline runs",
                        "Which datasets need attention?",
                        "Summarize workspace metrics",
                    ],
                )

        # 6. Health / errors / attention
        health_terms = ("attention", "error", "issue", "problem", "broken", "fail", "warn")
        if any(w in q for w in health_terms):
            flagged = [d for d in dataset_items if d.status in ("error", "processing")]
            failed_runs = [r for r in recent_runs if r["status"] == "failed"]
            if not flagged and not failed_runs:
                reply = (
                    f"Everything looks healthy across {total_datasets} dataset(s) and "
                    f"{len(recent_runs)} recent pipeline run(s)."
                )
            else:
                parts: list[str] = []
                if flagged:
                    ds_desc = ", ".join(f"{d.name} ({d.status})" for d in flagged)
                    parts.append(f"Datasets needing attention: {ds_desc}.")
                if failed_runs:
                    run_desc = ", ".join(str(r["pipeline_name"]) for r in failed_runs)
                    parts.append(f"Failed pipeline run(s): {run_desc}.")
                reply = " ".join(parts)
            return AssistantQueryResponse(
                intent="health_attention",
                reply=reply,
                suggestions=[
                    "Show recent pipeline runs",
                    "List recent workspace activity",
                    "Summarize workspace metrics",
                ],
            )

        # 7. Largest / size / records (skip if explicitly asking about ML models)
        size_terms = ("largest", "biggest", "most", "top", "size", "volume")
        if any(w in q for w in size_terms) and not any(m in q for m in ("model", "ml")):
            if not dataset_items:
                reply = "No datasets are registered in the catalog yet."
            else:
                top_ds = max(dataset_items, key=lambda d: d.record_count)
                reply = (
                    f"The largest dataset is '{top_ds.name}' ({top_ds.source}) with "
                    f"{_format_compact(top_ds.record_count)} records "
                    f"({_format_bytes(top_ds.size_bytes)}, status: {top_ds.status})."
                )
            return AssistantQueryResponse(
                intent="largest_dataset",
                reply=reply,
                suggestions=[
                    "List all data sources",
                    "Which datasets need attention?",
                    "Suggest a SQL query",
                ],
            )

        # 8. Data Sources
        if "source" in q:
            if not dataset_items:
                reply = "No data sources are active because no datasets are registered yet."
            else:
                counts: dict[str, int] = {}
                for d in dataset_items:
                    counts[d.source] = counts.get(d.source, 0) + 1
                summary_str = ", ".join(f"{src} ({cnt})" for src, cnt in counts.items())
                reply = f"Active data sources across {total_datasets} dataset(s): {summary_str}."
            return AssistantQueryResponse(
                intent="data_sources",
                reply=reply,
                suggestions=[
                    "Which dataset has the most records?",
                    "List active pipelines",
                    "Summarize workspace metrics",
                ],
            )

        # 9. Datasets list
        if "dataset" in q or q == "data":
            if not dataset_items:
                reply = "Your catalog currently has 0 registered datasets."
            else:
                preview = ", ".join(
                    f"{d.name} [{d.status}, {_format_compact(d.record_count)} rows]"
                    for d in dataset_items[:5]
                )
                reply = f"Cataloged datasets ({total_datasets}): {preview}."
            return AssistantQueryResponse(
                intent="datasets_list",
                reply=reply,
                suggestions=[
                    "Which dataset has the most records?",
                    "Which datasets need attention?",
                    "List all data sources",
                ],
            )

        # 10. Pipelines & Runs
        if any(w in q for w in ("pipeline", "etl", "run", "runs", "schedule", "throughput")):
            if not pipelines and not recent_runs:
                reply = "No pipelines or pipeline runs have been recorded yet."
            else:
                succeeded = sum(1 for r in recent_runs if r["status"] == "succeeded")
                pipe_str = (
                    ", ".join(f"{p.name} ({p.schedule})" for p in active_pipelines[:4]) or "none"
                )
                run_str = (
                    ", ".join(f"{r['pipeline_name']} [{r['status']}]" for r in recent_runs[:3])
                    or "none"
                )
                reply = (
                    f"{len(active_pipelines)} of {total_pipelines} pipeline(s) are active "
                    f"({pipe_str}). Across {len(recent_runs)} recent run(s), "
                    f"{succeeded} succeeded. Latest: {run_str}."
                )
            return AssistantQueryResponse(
                intent="pipelines",
                reply=reply,
                suggestions=[
                    "Which datasets need attention?",
                    "List registered ML models",
                    "Suggest a SQL query",
                ],
            )

        # 11. ML Models
        if any(w in q for w in ("model", "ml", "accuracy", "predict", "train")):
            if not models:
                reply = "No ML models are currently registered in the Model Registry."
            else:
                scored = [m for m in models if m.accuracy is not None]
                best_note = ""
                if scored:
                    best = max(scored, key=lambda m: float(m.accuracy or 0.0))
                    avg_acc = sum(float(m.accuracy or 0.0) for m in scored) / len(scored)
                    best_note = (
                        f" Top model: {best.name} {best.version} "
                        f"({float(best.accuracy) * 100:.1f}%), average accuracy across "
                        f"{len(scored)} scored model(s): {avg_acc * 100:.1f}%."
                    )
                model_list = "; ".join(
                    f"{m.name} {m.version} ({m.algorithm}, {m.status})" for m in models[:5]
                )
                reply = f"Registered ML models ({total_models}): {model_list}.{best_note}"
            return AssistantQueryResponse(
                intent="ml_models",
                reply=reply,
                suggestions=[
                    "Summarize workspace metrics",
                    "Show recent pipeline runs",
                    "List recent workspace activity",
                ],
            )

        # 12. Activity / Audit / Notifications
        if any(w in q for w in ("activity", "audit", "notification", "event", "recent", "log")):
            if not activities:
                reply = "No workspace activity events have been logged yet."
            else:
                items_str = "; ".join(
                    f"{a.action} on {a.resource_name} by {a.actor_name} ({a.status})"
                    for a in activities[:4]
                )
                reply = f"Latest workspace events: {items_str}."
            return AssistantQueryResponse(
                intent="activity",
                reply=reply,
                suggestions=[
                    "Summarize workspace metrics",
                    "Which datasets need attention?",
                    "List registered ML models",
                ],
            )

        # 13. SQL Suggestions
        if any(w in q for w in ("sql", "query", "select", "table")):
            return AssistantQueryResponse(
                intent="sql_help",
                reply=(
                    "In the SQL Workspace you can run read-only SELECT or WITH queries against "
                    "datasets, pipelines, pipeline_runs, ml_models, and workspace_activities. "
                    "For example: SELECT name, source, record_count, status FROM datasets "
                    "ORDER BY record_count DESC LIMIT 10;"
                ),
                suggestions=[
                    "Which dataset has the most records?",
                    "Show recent pipeline runs",
                    "List registered ML models",
                ],
            )

        # 14. Summary / Metrics / Count
        if any(
            w in q
            for w in ("summary", "summarize", "metric", "stat", "kpi", "status", "count", "total")
        ):
            return AssistantQueryResponse(
                intent="workspace_summary",
                reply=(
                    f"Workspace summary for '{current_user.workspace_name}': "
                    f"{total_datasets} dataset(s), {len(active_pipelines)} active pipeline(s), "
                    f"{total_models} ML model(s), and {total_gb:.2f} GB "
                    f"({_format_compact(total_records)} records) processed."
                ),
                suggestions=[
                    "Which datasets need attention?",
                    "List registered ML models",
                    "List recent workspace activity",
                ],
            )

        # 15. Natural helpful guidance (no robotic "I searched your live workspace for...")
        return AssistantQueryResponse(
            intent="guidance",
            reply=(
                "I can help you inspect live datasets, pipeline runs, ML models, workspace "
                "activity, or DataSphere's architecture and SQL queries. Try asking about a "
                "specific dataset (e.g. 'clickstream'), model accuracy, what the project does, "
                "or which items need attention."
            ),
            suggestions=[
                "Explain what this project is",
                "Which datasets need attention?",
                "Show top performing ML model",
            ],
        )
