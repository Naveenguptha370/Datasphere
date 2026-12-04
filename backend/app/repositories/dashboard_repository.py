"""Repository for Dashboard aggregations, pipeline runs, ML models, and activities."""

from collections import defaultdict

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.activity import WorkspaceActivity
from app.models.ml_model import MLModel
from app.models.pipeline import Pipeline, PipelineRun


class DashboardRepository:
    """Read-optimized queries powering the DataSphere Dashboard."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def count_active_pipelines(self) -> int:
        """Count pipelines currently marked active."""
        stmt = select(func.count()).select_from(Pipeline).where(Pipeline.status == "active")
        return int(self.db.scalar(stmt) or 0)

    def count_ml_models(self) -> int:
        """Count registered ML models."""
        stmt = select(func.count()).select_from(MLModel)
        return int(self.db.scalar(stmt) or 0)

    def sum_processing_totals(self) -> tuple[int, int]:
        """Return (total_bytes_processed, total_records_processed) from pipeline runs."""
        stmt = select(
            func.coalesce(func.sum(PipelineRun.bytes_processed), 0),
            func.coalesce(func.sum(PipelineRun.records_processed), 0),
        )
        row = self.db.execute(stmt).one()
        return int(row[0] or 0), int(row[1] or 0)

    def has_demo_records(self) -> bool:
        """Check whether demo pipeline runs or ML models exist."""
        run_count = self.db.scalar(
            select(func.count()).select_from(PipelineRun).where(PipelineRun.is_demo.is_(True))
        )
        model_count = self.db.scalar(
            select(func.count()).select_from(MLModel).where(MLModel.is_demo.is_(True))
        )
        return int(run_count or 0) > 0 or int(model_count or 0) > 0

    def get_processing_history(self, max_days: int = 14) -> list[dict[str, object]]:
        """Aggregate pipeline run volume and records grouped by UTC date."""
        stmt = select(
            PipelineRun.started_at,
            PipelineRun.records_processed,
            PipelineRun.bytes_processed,
        ).order_by(PipelineRun.started_at.asc())
        rows = self.db.execute(stmt).all()

        daily_records: dict[str, int] = defaultdict(int)
        daily_bytes: dict[str, int] = defaultdict(int)
        for started_at, records_processed, bytes_processed in rows:
            date_key = started_at.strftime("%Y-%m-%d")
            daily_records[date_key] += int(records_processed or 0)
            daily_bytes[date_key] += int(bytes_processed or 0)

        sorted_dates = sorted(daily_records.keys())[-max_days:]
        return [
            {
                "date": day,
                "records_processed": daily_records[day],
                "volume_gb": round(daily_bytes[day] / (1024**3), 3),
            }
            for day in sorted_dates
        ]

    def list_recent_pipeline_runs(self, limit: int = 6) -> list[dict[str, object]]:
        """Return recent pipeline executions joined with their parent pipeline name."""
        stmt = (
            select(
                PipelineRun.id,
                Pipeline.name.label("pipeline_name"),
                PipelineRun.status,
                PipelineRun.records_processed,
                PipelineRun.duration_seconds,
                PipelineRun.started_at,
                PipelineRun.is_demo,
            )
            .join(Pipeline, PipelineRun.pipeline_id == Pipeline.id)
            .order_by(PipelineRun.started_at.desc())
            .limit(limit)
        )
        rows = self.db.execute(stmt).all()
        return [
            {
                "id": row.id,
                "pipeline_name": row.pipeline_name,
                "status": row.status,
                "records_processed": int(row.records_processed),
                "duration_seconds": int(row.duration_seconds),
                "started_at": row.started_at,
                "is_demo": bool(row.is_demo),
            }
            for row in rows
        ]

    def list_recent_activities(self, limit: int = 10) -> tuple[list[WorkspaceActivity], int]:
        """Return recent workspace activity events and total count."""
        total = int(self.db.scalar(select(func.count()).select_from(WorkspaceActivity)) or 0)
        stmt = (
            select(WorkspaceActivity)
            .order_by(WorkspaceActivity.created_at.desc())
            .limit(limit)
        )
        items = list(self.db.scalars(stmt).all())
        return items, total

    def list_pipelines(self, limit: int = 25) -> tuple[list[Pipeline], int]:
        """Return registered pipelines ordered by most recently updated."""
        total = int(self.db.scalar(select(func.count()).select_from(Pipeline)) or 0)
        stmt = select(Pipeline).order_by(Pipeline.updated_at.desc()).limit(limit)
        items = list(self.db.scalars(stmt).all())
        return items, total

    def list_models(
        self,
        *,
        limit: int = 25,
        status: str | None = None,
    ) -> tuple[list[MLModel], int]:
        """Return registered ML models optionally filtered by lifecycle status."""
        filters = []
        if status and status.lower() != "all":
            filters.append(MLModel.status == status.strip().lower())

        count_stmt = select(func.count()).select_from(MLModel)
        list_stmt = select(MLModel).order_by(MLModel.updated_at.desc()).limit(limit)
        if filters:
            count_stmt = count_stmt.where(*filters)
            list_stmt = list_stmt.where(*filters)

        total = int(self.db.scalar(count_stmt) or 0)
        items = list(self.db.scalars(list_stmt).all())
        return items, total
