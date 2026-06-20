import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from uuid import uuid4
from datetime import datetime, timedelta, timezone
from sqlalchemy.future import select

from app.models.database import Signal, Trend, Forecast, PlatformType
from app.services.forecasting import forecasting_service

@pytest.mark.asyncio
async def test_forecasting_insufficient_data(db_session):
    trend_id = uuid4()
    trend = Trend(
        id=trend_id,
        topic="Nano technology",
        stage="embryonic",
        confidence=0.5
    )
    # Add only 1 signal (not enough data points)
    sig = Signal(
        id=uuid4(),
        text="A single quantum physics nanotech signal",
        platform=PlatformType.REDDIT,
        created_at=datetime.now(timezone.utc),
        trend_id=trend_id
    )
    db_session.add_all([trend, sig])
    await db_session.commit()

    # Capture db_session reference to patch async_session_factory
    mock_factory = MagicMock()
    mock_factory.return_value.__aenter__ = AsyncMock(return_value=db_session)
    mock_factory.return_value.__aexit__ = AsyncMock(return_value=None)

    with patch("app.services.forecasting.async_session_factory", mock_factory):
        res = await forecasting_service.generate_trend_forecast(str(trend_id))
        assert res["status"] == "insufficient_data"
        assert "Forecast available once" in res["message"]

@pytest.mark.asyncio
async def test_forecasting_trending_series(db_session, client, auth_headers):
    trend_id = uuid4()
    trend = Trend(
        id=trend_id,
        topic="AI Agents Expansion",
        stage="emerging",
        confidence=0.6,
        metadata_={}
    )
    db_session.add(trend)
    await db_session.commit()

    # Add 10 signals representing an upward trend (more signals over time)
    base_time = datetime.now(timezone.utc) - timedelta(days=5)
    signals = []
    # Day -5: 1 signal, Day -4: 1 signal, Day -3: 2 signals, Day -2: 3 signals, Day -1: 3 signals
    for offset, count in [(0, 1), (1, 1), (2, 2), (3, 3), (4, 3)]:
        for _ in range(count):
            signals.append(Signal(
                id=uuid4(),
                text="Artificial intelligence agents scaling up fast globally",
                platform=PlatformType.TWITTER,
                created_at=base_time + timedelta(days=offset),
                trend_id=trend_id
            ))
    db_session.add_all(signals)
    await db_session.commit()

    mock_factory = MagicMock()
    mock_factory.return_value.__aenter__ = AsyncMock(return_value=db_session)
    mock_factory.return_value.__aexit__ = AsyncMock(return_value=None)

    mock_ws = AsyncMock()

    with patch("app.services.forecasting.async_session_factory", mock_factory), \
         patch("app.api.websocket.manager.broadcast", mock_ws):
         
        # Generate forecast
        res = await forecasting_service.generate_trend_forecast(str(trend_id))
        
        assert res["status"] == "success"
        assert "predictions" in res
        assert len(res["predictions"]) == 21
        assert float(res["virality_score"]) > 40.0
        
        # Verify forecast saved to DB
        db_forecasts = await db_session.execute(
            select(Forecast).where(Forecast.trend_id == trend_id, Forecast.model_version == "ensemble-combined")
        )
        records = db_forecasts.scalars().all()
        assert len(records) == 21
        
        # Verify WebSocket broadcast is triggered by the ForecastConsumer
        from app.services.kafka_consumer import ForecastConsumer
        consumer = ForecastConsumer()
        await consumer.process_message({"trend_id": str(trend_id), "forecasts": res["predictions"]})
        
        assert mock_ws.call_count >= 1
        called_args = mock_ws.call_args[0][0]
        assert called_args["type"] == "forecast_update"

        # ── Test API endpoint ──
        resp = await client.get(f"/api/trends/{trend_id}/forecast", headers=auth_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "success"
        assert len(data["predictions"]) == 21
