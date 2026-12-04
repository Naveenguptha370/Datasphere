"""Development-only seed script for DataSphere Sprint 1.

Populates clearly tagged demo datasets, pipelines, pipeline runs, ML models,
and workspace activities in PostgreSQL for local UI development.

Usage (from repository root):
    backend\\.venv\\Scripts\\python.exe scripts\\seed_dev.py
    backend\\.venv\\Scripts\\python.exe scripts\\seed_dev.py --clear-demo
"""

from __future__ import annotations

import argparse
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path

# Ensure backend package is importable when running from repository root
REPO_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = REPO_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import delete, select  # noqa: E402

from app.core.config import get_settings  # noqa: E402
from app.core.database import SessionLocal  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.models import (  # noqa: E402
    Dataset,
    DataSource,
    MLModel,
    Pipeline,
    PipelineRun,
    User,
    WorkspaceActivity,
)


def clear_demo_records() -> None:
    """Remove all records tagged with is_demo=True."""
    with SessionLocal() as db:
        db.execute(delete(WorkspaceActivity).where(WorkspaceActivity.is_demo.is_(True)))
        db.execute(delete(PipelineRun).where(PipelineRun.is_demo.is_(True)))
        db.execute(delete(Pipeline).where(Pipeline.is_demo.is_(True)))
        db.execute(delete(Dataset).where(Dataset.is_demo.is_(True)))
        db.execute(delete(DataSource).where(DataSource.is_demo.is_(True)))
        db.execute(delete(MLModel).where(MLModel.is_demo.is_(True)))
        db.commit()
    print("[seed_dev] Cleared all demo records (is_demo=True).")


def seed_demo_data() -> None:
    """Insert idempotent development demo records into the configured database."""
    settings = get_settings()
    if settings.app_env != "development":
        raise SystemExit(
            f"Refusing to seed demo data when APP_ENV='{settings.app_env}'. "
            "Set APP_ENV=development."
        )

    now = datetime.now(UTC)

    with SessionLocal() as db:
        demo_user = db.scalar(select(User).where(User.email == "demo@datasphere.io"))
        if demo_user is None:
            # Clean up any legacy .local demo account if present
            db.execute(delete(User).where(User.email == "demo@datasphere.local"))
            demo_user = User(
                email="demo@datasphere.io",
                full_name="Aanya Sharma (Demo)",
                hashed_password=hash_password("DemoPass123!"),
                role="admin",
                workspace_name="Enterprise Analytics",
                is_active=True,
            )
            db.add(demo_user)
            db.flush()

        existing_demo = db.scalar(select(Dataset).where(Dataset.is_demo.is_(True)).limit(1))
        if existing_demo is not None:
            db.commit()
            print("[seed_dev] Demo records already exist. Use --clear-demo to reset.")
            return

        sources = [
            DataSource(
                name="Enterprise Data Warehouse",
                connector_type="postgresql",
                host="warehouse.internal",
                port=5432,
                database_name="analytics_prod",
                sync_mode="incremental",
                status="connected",
                last_tested_at=now - timedelta(hours=1),
                is_demo=True,
                owner_id=demo_user.id,
            ),
            DataSource(
                name="Kafka Event Stream",
                connector_type="kafka",
                host="kafka-broker-01.internal",
                port=9092,
                bucket_or_topic="web.clickstream.events",
                sync_mode="streaming",
                status="connected",
                last_tested_at=now - timedelta(hours=2),
                is_demo=True,
                owner_id=demo_user.id,
            ),
            DataSource(
                name="S3 Data Lake",
                connector_type="s3",
                bucket_or_topic="s3://datasphere-raw-telemetry",
                sync_mode="batch",
                status="connected",
                last_tested_at=now - timedelta(hours=3),
                is_demo=True,
                owner_id=demo_user.id,
            ),
        ]
        db.add_all(sources)
        db.flush()

        datasets = [
            Dataset(
                name="customer_transactions_q4",
                source="Enterprise Data Warehouse",
                format="parquet",
                description="Demo retail transaction ledger partitioned by region.",
                record_count=1_842_910,
                size_bytes=4_294_967_296,
                status="validated",
                is_demo=True,
                owner_id=demo_user.id,
                created_at=now - timedelta(days=9),
                updated_at=now - timedelta(hours=2),
            ),
            Dataset(
                name="clickstream_events_web",
                source="Kafka Event Stream",
                format="jsonl",
                description="Demo web session clickstream events.",
                record_count=8_410_520,
                size_bytes=12_884_901_888,
                status="active",
                is_demo=True,
                owner_id=demo_user.id,
                created_at=now - timedelta(days=6),
                updated_at=now - timedelta(hours=4),
            ),
            Dataset(
                name="supply_chain_telemetry",
                source="S3 Data Lake",
                format="csv",
                description="Demo logistics sensor readings and shipment checkpoints.",
                record_count=624_180,
                size_bytes=1_610_612_736,
                status="processing",
                is_demo=True,
                owner_id=demo_user.id,
                created_at=now - timedelta(days=4),
                updated_at=now - timedelta(minutes=35),
            ),
            Dataset(
                name="enterprise_crm_accounts",
                source="Salesforce Connector",
                format="parquet",
                description="Demo normalized B2B account hierarchy and ARR history.",
                record_count=148_900,
                size_bytes=536_870_912,
                status="validated",
                is_demo=True,
                owner_id=demo_user.id,
                created_at=now - timedelta(days=12),
                updated_at=now - timedelta(days=1),
            ),
            Dataset(
                name="support_ticket_embeddings",
                source="Snowflake Sync",
                format="parquet",
                description="Demo support interaction corpus prepared for NLP classification.",
                record_count=312_450,
                size_bytes=2_147_483_648,
                status="error",
                is_demo=True,
                owner_id=demo_user.id,
                created_at=now - timedelta(days=3),
                updated_at=now - timedelta(hours=7),
            ),
        ]
        db.add_all(datasets)

        pipelines = [
            Pipeline(
                name="Customer 360 Daily Sync",
                description="Joins CRM accounts with validated transaction aggregates.",
                schedule="0 2 * * *",
                status="active",
                is_demo=True,
                owner_id=demo_user.id,
            ),
            Pipeline(
                name="Clickstream Sessionizer",
                description="Deduplicates and aggregates web session funnels hourly.",
                schedule="0 * * * *",
                status="active",
                is_demo=True,
                owner_id=demo_user.id,
            ),
            Pipeline(
                name="Supply Chain Anomaly ETL",
                description="Normalizes IoT telemetry and flags route delays.",
                schedule="*/30 * * * *",
                status="active",
                is_demo=True,
                owner_id=demo_user.id,
            ),
            Pipeline(
                name="Support Corpus Vectorizer",
                description="Tokenizes support transcripts for downstream ML scoring.",
                schedule="manual",
                status="paused",
                is_demo=True,
                owner_id=demo_user.id,
            ),
        ]
        db.add_all(pipelines)
        db.flush()

        # Build 7 days of historical pipeline runs so the chart reflects real DB rows
        daily_specs = [
            (6, 1_120_000, 3_400_000_000, 142, "succeeded"),
            (5, 1_480_000, 4_250_000_000, 168, "succeeded"),
            (4, 1_290_000, 3_910_000_000, 155, "succeeded"),
            (3, 1_940_000, 5_680_000_000, 210, "succeeded"),
            (2, 1_650_000, 4_890_000_000, 184, "failed"),
            (1, 2_310_000, 6_740_000_000, 229, "succeeded"),
            (0, 2_540_000, 7_420_000_000, 198, "running"),
        ]
        runs: list[PipelineRun] = []
        for idx, (days_ago, records, byte_count, duration, run_status) in enumerate(daily_specs):
            started = now - timedelta(days=days_ago, hours=idx % 5)
            runs.append(
                PipelineRun(
                    pipeline_id=pipelines[idx % len(pipelines)].id,
                    status=run_status,
                    records_processed=records,
                    bytes_processed=byte_count,
                    duration_seconds=duration,
                    started_at=started,
                    completed_at=None if run_status == "running" else started + timedelta(seconds=duration),
                    is_demo=True,
                )
            )
        db.add_all(runs)

        models = [
            MLModel(
                name="Churn Propensity Classifier",
                algorithm="XGBoost",
                version="v2.4.0",
                status="production",
                accuracy=0.924,
                is_demo=True,
                owner_id=demo_user.id,
            ),
            MLModel(
                name="Demand Forecast Regressor",
                algorithm="LightGBM",
                version="v1.8.2",
                status="production",
                accuracy=0.889,
                is_demo=True,
                owner_id=demo_user.id,
            ),
            MLModel(
                name="Shipment Delay Detector",
                algorithm="RandomForest",
                version="v1.1.0",
                status="staging",
                accuracy=0.861,
                is_demo=True,
                owner_id=demo_user.id,
            ),
        ]
        db.add_all(models)

        activities = [
            WorkspaceActivity(
                action="Pipeline run started",
                resource_type="pipeline",
                resource_name="Supply Chain Anomaly ETL",
                actor_name="Scheduler Service",
                status="info",
                details="Demo scheduled run processing 2.54M telemetry records.",
                is_demo=True,
                user_id=demo_user.id,
                created_at=now - timedelta(minutes=18),
            ),
            WorkspaceActivity(
                action="Dataset schema validated",
                resource_type="dataset",
                resource_name="customer_transactions_q4",
                actor_name=demo_user.full_name,
                status="success",
                details="Demo validation passed 14/14 column quality assertions.",
                is_demo=True,
                user_id=demo_user.id,
                created_at=now - timedelta(hours=2),
            ),
            WorkspaceActivity(
                action="Model promoted to production",
                resource_type="model",
                resource_name="Churn Propensity Classifier v2.4.0",
                actor_name=demo_user.full_name,
                status="success",
                details="Demo promotion after validation accuracy reached 92.4%.",
                is_demo=True,
                user_id=demo_user.id,
                created_at=now - timedelta(hours=5),
            ),
            WorkspaceActivity(
                action="Connector sync warning",
                resource_type="dataset",
                resource_name="support_ticket_embeddings",
                actor_name="Snowflake Sync",
                status="warning",
                details="Demo warning: 23 rows contained malformed UTF-8 sequences.",
                is_demo=True,
                user_id=demo_user.id,
                created_at=now - timedelta(hours=7),
            ),
        ]
        db.add_all(activities)
        db.commit()

    print("[seed_dev] Seeded DataSphere development demo records successfully.")
    print("[seed_dev] Demo account -> demo@datasphere.io / DemoPass123!")


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed development demo data for DataSphere.")
    parser.add_argument(
        "--clear-demo",
        action="store_true",
        help="Delete all demo records (is_demo=True) instead of inserting them.",
    )
    args = parser.parse_args()

    if args.clear_demo:
        clear_demo_records()
    else:
        seed_demo_data()


if __name__ == "__main__":
    main()
