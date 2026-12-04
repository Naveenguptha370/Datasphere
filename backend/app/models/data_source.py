"""DataSource ORM model representing external or upload ingestion origins."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class DataSource(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Configured enterprise data source connector."""

    __tablename__ = "data_sources"

    name: Mapped[str] = mapped_column(String(140), nullable=False, index=True)
    connector_type: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    host: Mapped[str | None] = mapped_column(String(255), nullable=True)
    port: Mapped[int | None] = mapped_column(Integer, nullable=True)
    database_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    bucket_or_topic: Mapped[str | None] = mapped_column(String(255), nullable=True)
    sync_mode: Mapped[str] = mapped_column(String(40), default="batch", nullable=False)
    status: Mapped[str] = mapped_column(
        String(40),
        default="configured",
        nullable=False,
        index=True,
    )
    last_tested_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    owner_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
