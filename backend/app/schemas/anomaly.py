from pydantic import BaseModel, Field
from pydantic.types import UUID4
from datetime import datetime
from typing import Optional, Dict, Any


class AnomalyBase(BaseModel):
    anomaly_type: str = Field(..., pattern="^(spike|plateau|decline|sudden_emergence)$")
    magnitude: float
    confidence: float = Field(..., ge=0.0, le=1.0)
    baseline_value: Optional[float] = None
    observed_value: Optional[float] = None
    metadata_: Optional[Dict[str, Any]] = Field(default_factory=dict, alias="metadata")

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
