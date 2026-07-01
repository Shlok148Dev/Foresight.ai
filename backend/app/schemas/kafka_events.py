from datetime import datetime

from pydantic import BaseModel, Field


class SignalIngested(BaseModel):
    signal_id: str
    text: str
    platform: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class SignalProcessed(BaseModel):
    signal_id: str
    trend_id: str
    category: str | None = None
    processed_at: datetime = Field(default_factory=datetime.utcnow)
