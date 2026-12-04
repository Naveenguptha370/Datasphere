"""Repository for User persistence and lookup queries."""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User


class UserRepository:
    """Data access methods for the users table."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, user_id: UUID) -> User | None:
        """Fetch a user by primary key UUID."""
        stmt = select(User).where(User.id == user_id)
        return self.db.scalar(stmt)

    def get_by_email(self, email: str) -> User | None:
        """Fetch a user by normalized lowercase email address."""
        stmt = select(User).where(User.email == email.strip().lower())
        return self.db.scalar(stmt)

    def create(
        self,
        *,
        email: str,
        full_name: str,
        hashed_password: str,
        workspace_name: str,
        role: str = "analyst",
    ) -> User:
        """Persist a new user row and return the refreshed entity."""
        user = User(
            email=email.strip().lower(),
            full_name=full_name.strip(),
            hashed_password=hashed_password,
            workspace_name=workspace_name.strip(),
            role=role,
            is_active=True,
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user
