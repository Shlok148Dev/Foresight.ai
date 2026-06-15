from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.database import Anomaly
from app.schemas.anomaly import AnomalyCreate
import uuid

async def create_anomaly(
    db: AsyncSession, data: AnomalyCreate
) -> Anomaly:
    # Convert Pydantic object to dict, handling fields
    anomaly_dict = data.model_dump()
    # Map metadata_ to metadata if present in model_dump
    if "metadata_" in anomaly_dict:
        # DB expects metadata_ attribute mapping to metadata column
        pass
    anomaly = Anomaly(**anomaly_dict)
    db.add(anomaly)
    await db.commit()
    await db.refresh(anomaly)
    return anomaly

async def get_anomalies_for_trend(
    db: AsyncSession, trend_id: uuid.UUID
) -> list[Anomaly]:
    result = await db.execute(
        select(Anomaly)
        .where(Anomaly.trend_id == trend_id)
        .order_by(Anomaly.detected_at.desc())
    )
    return list(result.scalars().all())
