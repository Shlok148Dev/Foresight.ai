from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field
from pydantic.types import UUID4


class AnomalyBase(BaseModel):
    anomaly_type: str = Field(..., pattern="^(spike|plateau|decline|sudden_emergence)$")
    magnitude: float
    confidence: float = Field(..., ge=0.0, le=1.0)
    baseline_value: float | None = None
    observed_value: float | None = None
    metadata_: dict[str, Any] | None = Field(default_factory=dict, alias="metadata")

    class Config:
        populate_by_name = True


class AnomalyCreate(AnomalyBase):
    trend_id: UUID4


class AnomalyResponse(AnomalyBase):
    id: UUID4
    trend_id: UUID4
    detected_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True
        populate_by_name = True
