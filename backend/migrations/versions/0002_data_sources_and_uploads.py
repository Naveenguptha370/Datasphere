"""Add data_sources table and dataset upload schema columns.

Revision ID: 0002_data_sources_and_uploads
Revises: 0001_initial_schema
Create Date: 2026-12-04
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002_data_sources_and_uploads"
down_revision: str | Sequence[str] | None = "0001_initial_schema"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "data_sources",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("name", sa.String(length=140), nullable=False),
        sa.Column("connector_type", sa.String(length=40), nullable=False),
        sa.Column("host", sa.String(length=255), nullable=True),
        sa.Column("port", sa.Integer(), nullable=True),
        sa.Column("database_name", sa.String(length=120), nullable=True),
        sa.Column("bucket_or_topic", sa.String(length=255), nullable=True),
        sa.Column("sync_mode", sa.String(length=40), nullable=False, server_default="batch"),
        sa.Column("status", sa.String(length=40), nullable=False, server_default="configured"),
        sa.Column("last_tested_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("is_demo", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column(
            "owner_id",
            sa.Uuid(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_data_sources_name", "data_sources", ["name"], unique=False)
    op.create_index(
        "ix_data_sources_connector_type", "data_sources", ["connector_type"], unique=False
    )
    op.create_index("ix_data_sources_status", "data_sources", ["status"], unique=False)

    with op.batch_alter_table("datasets") as batch_op:
        batch_op.add_column(sa.Column("storage_path", sa.String(length=500), nullable=True))
        batch_op.add_column(sa.Column("columns_json", sa.Text(), nullable=True))
        batch_op.add_column(sa.Column("data_source_id", sa.Uuid(as_uuid=True), nullable=True))
        batch_op.create_foreign_key(
            "fk_datasets_data_source_id",
            "data_sources",
            ["data_source_id"],
            ["id"],
            ondelete="SET NULL",
        )


def downgrade() -> None:
    with op.batch_alter_table("datasets") as batch_op:
        batch_op.drop_constraint("fk_datasets_data_source_id", type_="foreignkey")
        batch_op.drop_column("data_source_id")
        batch_op.drop_column("columns_json")
        batch_op.drop_column("storage_path")

    op.drop_index("ix_data_sources_status", table_name="data_sources")
    op.drop_index("ix_data_sources_connector_type", table_name="data_sources")
    op.drop_index("ix_data_sources_name", table_name="data_sources")
    op.drop_table("data_sources")
