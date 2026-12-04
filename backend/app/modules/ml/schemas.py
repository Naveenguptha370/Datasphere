"""Pydantic schemas for ML Workbench training and Model Registry promotion."""

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

ModelStage = Literal["production", "staging", "training", "archived"]


class TrainModelRequest(BaseModel):
    """Payload to train and register a model run on a workspace dataset."""

    name: str = Field(min_length=2, max_length=160)
    algorithm: Literal["XGBoost", "LightGBM", "RandomForest", "LogisticRegression"] = "XGBoost"
    version: str = Field(default="v1.0.0", min_length=2, max_length=40)
    dataset_id: UUID


class PromoteModelRequest(BaseModel):
    """Payload to transition a registered model's lifecycle stage."""

    status: ModelStage
