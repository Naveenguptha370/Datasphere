"""Application configuration via environment variables and Pydantic settings."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
DEFAULT_SQLITE_PATH = (BACKEND_DIR / "datasphere_dev.db").as_posix()


class Settings(BaseSettings):
    """Typed runtime configuration loaded from environment variables or .env."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = Field(default="DataSphere API")
    app_version: str = Field(default="0.1.0")
    app_env: Literal["development", "staging", "production", "test"] = Field(
        default="development"
    )
    debug: bool = Field(default=False)
    log_level: str = Field(default="INFO")

    database_url: str = Field(default=f"sqlite:///{DEFAULT_SQLITE_PATH}")

    secret_key: str = Field(default="dev-only-change-before-production-32bytes")
    jwt_algorithm: str = Field(default="HS256")
    access_token_expire_minutes: int = Field(default=60, ge=5, le=10080)

    frontend_url: str = Field(default="http://localhost:5173")

    @field_validator("log_level")
    @classmethod
    def normalize_log_level(cls, value: str) -> str:
        """Ensure log level is uppercase and recognized."""
        normalized = value.strip().upper()
        valid = {"DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"}
        return normalized if normalized in valid else "INFO"

    @property
    def cors_origins(self) -> list[str]:
        """Parse comma-separated frontend origins for CORS."""
        origins = [origin.strip().rstrip("/") for origin in self.frontend_url.split(",")]
        return [origin for origin in origins if origin]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()
