from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class SignalIngested(BaseModel):
    signal_id: str
    text: str
    platform: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class SignalProcessed(BaseModel):
    signal_id: str
    detection_id: str
    category: Optional[str] = None
    processed_at: datetime = Field(default_factory=datetime.utcnow)
