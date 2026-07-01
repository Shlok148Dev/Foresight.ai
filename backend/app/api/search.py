"""
Foresight — Search API Router
==============================
Provides endpoints for text-based and keyword-based search
across both raw Signals and detected Trend Clusters.
"""


from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.detections import TrendOut, _trend_to_out
from app.api.signals import SignalOut, _signal_to_out
from app.db.database import get_db
from app.models.database import Signal, Trend, User
from app.services.auth import get_current_user

router = APIRouter(prefix="/search", tags=["search"])


class SearchResponse(BaseModel):
    signals: list[SignalOut]
    trends: list[TrendOut]
    query: str


@router.get("/", response_model=SearchResponse)
async def search_all(
    q: str = Query(default="", min_length=1),
    limit: int = Query(default=20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """
    Search both signals and trends matching the query string.
    Case-insensitive search against text, topics, and keywords.
    """
    search_pattern = f"%{q}%"

    # Search signals
    signal_query = (
        select(Signal)
        .where(Signal.text.ilike(search_pattern))
        .order_by(Signal.created_at.desc())
        .limit(limit)
    )
    signal_results = await db.execute(signal_query)
    signals = signal_results.scalars().all()

    # Search detections (use LIKE on topic/description; cast keywords for cross-DB compat)
    from sqlalchemy import String, cast

    detection_query = (
        select(Trend)
        .where(
            or_(
                Trend.topic.ilike(search_pattern),
                Trend.description.ilike(search_pattern),
                cast(Trend.keywords, String).ilike(search_pattern),
            )
        )
        .order_by(Trend.confidence.desc())
        .limit(limit)
    )
    detection_results = await db.execute(detection_query)
    detections = detection_results.scalars().all()

    return SearchResponse(
        signals=[_signal_to_out(s) for s in signals],
        trends=[_trend_to_out(d) for d in detections],
        query=q,
    )
