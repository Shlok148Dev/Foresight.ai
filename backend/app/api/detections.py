"""
Foresight — Trends API
======================
CRUD endpoints for trend analysis + pipeline trigger.
Follows Technical Bible §4.2 — Detection Endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException, Query, status, BackgroundTasks
from pydantic import BaseModel, Field
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from datetime import datetime
import logging

from app.db.database import get_db
from app.models.database import Trend, SpreadStage, User, Forecast
from app.services.auth import get_current_user
from app.schemas.anomaly import AnomalyResponse
from app.cache.redis_cache import (
    cache_get,
    cache_set,
    cache_delete_pattern,
    trend_list_key,
    trend_detail_key,
)

logger = logging.getLogger("foresight.api.trends")
router = APIRouter(prefix="/trends", tags=["trends"])


# ── Schemas ──────────────────────────────────────────────────────


class TrendOut(BaseModel):
    id: str
    topic: str
    description: Optional[str]
    stage: str
    confidence: float
    signal_count: int
    velocity: float
    platforms: list[str]
    keywords: list[str]
    action_prompt: Optional[str]
    first_seen: str
    last_updated: str
    metadata: Optional[dict] = None

    class Config:
        from_attributes = True


class TrendListResponse(BaseModel):
    trends: list[TrendOut]
    total: int
    limit: int
    offset: int


class PipelineResponse(BaseModel):
    status: str
    trends_created: int
    signals_processed: int
    message: str


# ── Helper ───────────────────────────────────────────────────────


def _trend_to_out(d: Trend) -> TrendOut:
    return TrendOut(
        id=str(d.id),
        topic=d.topic,
        description=d.description,
        stage=d.stage.value if d.stage else "embryonic",
        confidence=d.confidence or 0.0,
        signal_count=d.signal_count or 0,
        velocity=d.velocity or 0.0,
        platforms=d.platforms or [],
        keywords=d.keywords or [],
        action_prompt=d.action_prompt,
        first_seen=d.first_seen.isoformat() if d.first_seen else "",
        last_updated=d.last_updated.isoformat() if d.last_updated else "",
        metadata=d.metadata_ or {},
    )


# ── Endpoints ────────────────────────────────────────────────────


@router.get("/", response_model=TrendListResponse)
async def list_trends(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    stage: Optional[SpreadStage] = None,
    min_confidence: Optional[float] = Query(default=None, ge=0.0, le=1.0),
    sort_by: str = Query(
        default="confidence", pattern="^(confidence|velocity|signal_count|first_seen)$"
    ),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """
    List trend signals with filtering and sorting.

    Filters:
        - stage: embryonic, emerging, accelerating, peaking, declining
        - min_confidence: minimum confidence score (0.0 – 1.0)
        - sort_by: confidence | velocity | signal_count | first_seen
    """
    # Check cache first
    cache_key = trend_list_key(stage=stage.value if stage else None, limit=limit, offset=offset)
    cached = await cache_get(cache_key)
    if cached:
        return TrendListResponse(**cached)

    # Build query
    query = select(Trend)
    count_query = select(func.count(Trend.id))

    if stage:
        query = query.where(Trend.stage == stage)
        count_query = count_query.where(Trend.stage == stage)

    if min_confidence is not None:
        query = query.where(Trend.confidence >= min_confidence)
        count_query = count_query.where(Trend.confidence >= min_confidence)

    # Sorting
    sort_column = {
        "confidence": Trend.confidence.desc(),
        "velocity": Trend.velocity.desc(),
        "signal_count": Trend.signal_count.desc(),
        "first_seen": Trend.first_seen.desc(),
    }.get(sort_by, Trend.confidence.desc())

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    result = await db.execute(query.order_by(sort_column).limit(limit).offset(offset))
    detections = result.scalars().all()

    response = TrendListResponse(
        trends=[_trend_to_out(d) for d in detections],
        total=total,
        limit=limit,
        offset=offset,
    )

    # Cache the result
    await cache_set(cache_key, response.model_dump(), ttl=120)  # 2 min cache
    return response


@router.get("/{id}", response_model=TrendOut)
async def get_trend(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Get a single emerging trend by ID with details."""
    from uuid import UUID

    # Check cache
    cache_key = trend_detail_key(id)
    cached = await cache_get(cache_key)
    if cached:
        return TrendOut(**cached)

    try:
        uid = UUID(id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid trend ID format")

    result = await db.execute(select(Trend).where(Trend.id == uid))
    detection = result.scalar_one_or_none()

    if not detection:
        raise HTTPException(status_code=404, detail="Trend not found")

    out = _trend_to_out(detection)
    await cache_set(cache_key, out.model_dump(), ttl=120)
    return out


@router.post("/run-pipeline", response_model=PipelineResponse)
async def trigger_trend_pipeline(
    window_hours: int = Query(default=24, ge=1, le=168),
    background_tasks: BackgroundTasks = None,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """
    Manually trigger the NLP trend detection pipeline.
    Clusters recent signals and creates emerging trends.
    """
    from app.services.detection import run_detection_pipeline

    detections = await run_detection_pipeline(db, window_hours=window_hours)

    # Invalidate trend caches
    await cache_delete_pattern("detections:*")

    return PipelineResponse(
        status="completed",
        trends_created=len(detections),
        signals_processed=sum(d.signal_count or 0 for d in detections),
        message=f"Pipeline found {len(detections)} trend clusters in the last {window_hours}h",
    )


@router.get("/stages/summary")
async def trend_stage_summary(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Get a summary count of emerging trends by stage."""
    result = await db.execute(select(Trend.stage, func.count(Trend.id)).group_by(Trend.stage))

    summary = {row[0].value: row[1] for row in result.all()}

    # Ensure all stages are present
    for stage in SpreadStage:
        if stage.value not in summary:
            summary[stage.value] = 0

    return {
        "stages": summary,
        "total": sum(summary.values()),
    }


@router.get("/{detection_id}/anomalies", response_model=list[AnomalyResponse])
async def get_detection_anomalies(
    detection_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Get all anomalies associated with a specific detection/trend."""
    from uuid import UUID
    from app.crud.anomaly import get_anomalies_for_trend
    from app.schemas.anomaly import AnomalyResponse

    try:
        uid = UUID(detection_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid detection ID format")

    # First verify detection exists
    result = await db.execute(select(Trend).where(Trend.id == uid))
    detection = result.scalar_one_or_none()
    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")

    anomalies = await get_anomalies_for_trend(db, uid)
    return [
        AnomalyResponse(
            id=a.id,
            trend_id=a.trend_id,
            anomaly_type=a.anomaly_type,
            detected_at=a.detected_at,
            magnitude=a.magnitude,
            confidence=a.confidence,
            baseline_value=a.baseline_value,
            observed_value=a.observed_value,
            metadata=a.metadata_ if isinstance(a.metadata_, dict) else {},
            created_at=a.created_at,
        )
        for a in anomalies
    ]


# ── Route Stubs (Phase 3 Targets) ──────────────────────────────


@router.get("/{id}/forecast")
async def get_trend_forecast(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Get 21-day Prophet prediction forecast."""
    from uuid import UUID

    try:
        uid = UUID(id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid trend ID format")

    # Verify trend exists
    trend_result = await db.execute(select(Trend).where(Trend.id == uid))
    trend = trend_result.scalar_one_or_none()
    if not trend:
        raise HTTPException(status_code=404, detail="Trend not found")

    result = await db.execute(
        select(Forecast)
        .where(Forecast.trend_id == uid, Forecast.model_version == "ensemble-combined")
        .order_by(Forecast.forecast_date.asc())
    )
    forecasts = result.scalars().all()

    if not forecasts:
        return {
            "status": "insufficient_data",
            "message": "Forecast available once more signal history accumulates",
            "trend_id": id,
            "predictions": [],
        }

    return {
        "status": "success",
        "trend_id": id,
        "topic": trend.topic,
        "virality_score": trend.metadata_.get("virality_score") if trend.metadata_ else None,
        "peak_day": trend.metadata_.get("predicted_peak_day") if trend.metadata_ else None,
        "mainstream_eta": trend.metadata_.get("mainstream_eta") if trend.metadata_ else None,
        "predictions": [
            {
                "date": f.forecast_date.strftime("%Y-%m-%d"),
                "predicted_mentions": f.predicted_mentions,
                "predicted_stage": f.predicted_stage.value if f.predicted_stage else None,
                "confidence_lower": f.confidence_lower,
                "confidence_upper": f.confidence_upper,
            }
            for f in forecasts
        ],
    }


@router.get("/{id}/propagation")
async def get_trend_propagation(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Get influence propagation graph structure."""
    from uuid import UUID
    from app.models.database import Propagation

    try:
        uid = UUID(id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid trend ID format")

    # Verify trend exists
    trend_result = await db.execute(select(Trend).where(Trend.id == uid))
    trend = trend_result.scalar_one_or_none()
    if not trend:
        raise HTTPException(status_code=404, detail="Trend not found")

    result = await db.execute(select(Propagation).where(Propagation.trend_id == uid))
    prop = result.scalar_one_or_none()

    if not prop:
        return {
            "status": "success",
            "trend_id": id,
            "nodes": [],
            "edges": [],
            "virality_coefficient": 0.0,
        }

    return {
        "status": "success",
        "trend_id": id,
        "nodes": prop.spread_path.get("nodes", []),
        "edges": prop.spread_path.get("edges", []),
        "virality_coefficient": prop.virality_coefficient,
        "decay_probability": prop.decay_probability,
        "mainstream_eta_hours": prop.mainstream_eta_hours,
    }


@router.get("/{id}/anomalies")
async def get_trend_anomalies(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Get detected anomalies for a trend."""
    from uuid import UUID
    from app.models.database import Anomaly

    try:
        uid = UUID(id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid trend ID format")

    # Verify trend exists
    trend_result = await db.execute(select(Trend).where(Trend.id == uid))
    trend = trend_result.scalar_one_or_none()
    if not trend:
        raise HTTPException(status_code=404, detail="Trend not found")

    result = await db.execute(
        select(Anomaly).where(Anomaly.trend_id == uid).order_by(Anomaly.created_at.desc())
    )
    anomalies = result.scalars().all()

    return {
        "status": "success",
        "trend_id": id,
        "anomalies": [
            {
                "id": str(an.id),
                "anomaly_type": an.anomaly_type,
                "detected_at": an.detected_at.isoformat() if an.detected_at else None,
                "magnitude": an.magnitude,
                "confidence": an.confidence,
                "baseline_value": an.baseline_value,
                "observed_value": an.observed_value,
                "metadata": an.metadata_,
            }
            for an in anomalies
        ],
    }


@router.get("/{id}/comparison")
async def get_trend_comparison(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Get side-by-side comparison of empirical and simulated predictions."""
    from uuid import UUID
    from app.models.database import Propagation, Forecast
    from app.services.mirofish_integration import mirofish_simulator
    
    try:
        uid = UUID(id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid trend ID format")
        
    # Verify trend exists
    trend_result = await db.execute(select(Trend).where(Trend.id == uid))
    trend = trend_result.scalar_one_or_none()
    if not trend:
        raise HTTPException(status_code=404, detail="Trend not found")
        
    # 1. Fetch Empirical Ensemble (Prophet Forecasts)
    forecast_result = await db.execute(
        select(Forecast)
        .where(Forecast.trend_id == uid, Forecast.model_version == "ensemble-combined")
        .order_by(Forecast.forecast_date.asc())
    )
    forecasts = forecast_result.scalars().all()
    
    empirical_data = {
        "status": "success" if forecasts else "insufficient_data",
        "predictions": [
            {
                "date": f.forecast_date.strftime("%Y-%m-%d"),
                "predicted_mentions": f.predicted_mentions,
                "predicted_stage": f.predicted_stage.value if f.predicted_stage else None,
                "confidence_lower": f.confidence_lower,
                "confidence_upper": f.confidence_upper,
            }
            for f in forecasts
        ]
    }
    
    # 2. Fetch or Run Simulated Social Reaction (MiroFish)
    prop_result = await db.execute(select(Propagation).where(Propagation.trend_id == uid))
    prop = prop_result.scalars().all()
    
    # Filter or find a MiroFish record
    mirofish_prop = None
    for p in prop:
        if p.simulation_data and "twitter_actions" in p.simulation_data:
            mirofish_prop = p
            break
            
    if not mirofish_prop:
        # Trigger MiroFish simulation dynamically
        signal_dict = {
            "id": str(trend.id),
            "text": trend.description or trend.topic,
            "keywords": trend.keywords or [],
            "confidence": int((trend.confidence or 0.5) * 100)
        }
        sim_res = mirofish_simulator.simulate_trend_spread(signal_dict)
        
        # Save to DB
        mirofish_prop = Propagation(
            trend_id=uid,
            agent_count=2,
            monte_carlo_runs=1,
            virality_coefficient=sim_res.get("virality_coefficient", 0.0),
            decay_probability=sim_res.get("decay_probability", 0.0),
            mainstream_eta_hours=sim_res.get("mainstream_eta_hours", 0.0),
            spread_path=sim_res,
            simulation_data=sim_res
        )
        db.add(mirofish_prop)
        await db.commit()
    else:
        sim_res = mirofish_prop.simulation_data
        
    simulated_data = {
        "status": "success",
        "virality_coefficient": mirofish_prop.virality_coefficient,
        "decay_probability": mirofish_prop.decay_probability,
        "mainstream_eta_hours": mirofish_prop.mainstream_eta_hours,
        "twitter_actions": sim_res.get("twitter_actions", []),
        "reddit_actions": sim_res.get("reddit_actions", []),
        "timeline": sim_res.get("timeline", [])
    }
    
    # Determine directional agreement
    if empirical_data["status"] == "insufficient_data":
        directional_agreement = "not_directly_comparable"
    else:
        # If we have both, check agreement
        # (e.g. check if simulated virality is high and empirical forecast shows positive trend)
        directional_agreement = "aligned"  # Default placeholder for when both exist
        
    return {
        "status": "success",
        "trend_id": id,
        "topic": trend.topic,
        "directional_agreement": directional_agreement,
        "empirical_ensemble": empirical_data,
        "simulated_social_reaction": simulated_data
    }
