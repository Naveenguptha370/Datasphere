"""MLModel ORM model for the Model Registry and Dashboard metrics."""

from uuid import UUID

from sqlalchemy import Boolean, Float, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class MLModel(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Registered machine learning model metadata."""

    __tablename__ = "ml_models"

    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    algorithm: Mapped[str] = mapped_column(String(100), nullable=False)
    version: Mapped[str] = mapped_column(String(40), default="v1.0.0", nullable=False)
    status: Mapped[str] = mapped_column(String(40), default="staging", nullable=False, index=True)
    accuracy: Mapped[float | None] = mapped_column(Float, nullable=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    owner_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
