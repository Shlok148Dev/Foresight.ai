from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

import pytest
from sqlalchemy.future import select

from app.models.database import Forecast, PlatformType, Signal, Trend
from app.services.forecasting import forecasting_service


@pytest.mark.asyncio
async def test_ensemble_voting_combination_and_weights(db_session):
    trend_id = uuid4()
    trend = Trend(
        id=trend_id, topic="Ensemble Deep Dive", stage="emerging", confidence=0.7, metadata_={}
    )
    db_session.add(trend)
    await db_session.commit()

    # Add 12 signals spanning 12 different days (so Theta runs, but ES/ARIMA/Neural decline)
    base_time = datetime.now(timezone.utc) - timedelta(days=15)
    signals = []
    for i in range(12):
        signals.append(
            Signal(
                id=uuid4(),
                text=f"Signal day {i}",
                platform=PlatformType.REDDIT,
                created_at=base_time + timedelta(days=i),
                trend_id=trend_id,
            )
        )
    db_session.add_all(signals)
    await db_session.commit()

    mock_factory = MagicMock()
    mock_factory.return_value.__aenter__ = AsyncMock(return_value=db_session)
    mock_factory.return_value.__aexit__ = AsyncMock(return_value=None)

    mock_kafka = AsyncMock()

    with (
        patch("app.services.forecasting.async_session_factory", mock_factory),
        patch("app.services.forecasting.kafka_producer.publish", mock_kafka),
        patch("app.services.forecasting.init_ray", return_value=False),
    ):
        res = await forecasting_service.generate_trend_forecast(str(trend_id))

        assert res["status"] == "success"
        assert "predictions" in res

        # Verify both combined and individual forecasts are saved
        db_forecasts = await db_session.execute(
            select(Forecast).where(Forecast.trend_id == trend_id)
        )
        records = db_forecasts.scalars().all()
        versions = [r.model_version for r in records]

        # Prophet and Theta should run (history length = 12 days)
        # ES (needs 14), LSTM/TFT (needs 14), ARIMA (needs 30) should decline
        assert "ensemble-combined" in versions
        assert "prophet" in versions or "prophet-fallback-linear" in versions
        assert "theta" in versions
        assert "arima" not in versions

        # Verify weights were updated in trend metadata
        await db_session.refresh(trend)
        weights = trend.metadata_.get("model_weights")
        assert weights is not None
        assert "prophet" in weights or "prophet-fallback-linear" in weights
        assert "theta" in weights
