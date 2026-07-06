from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

import pytest
import ray

from app.models.database import PlatformType, Signal, Trend
from app.services.forecasting import forecasting_service
from app.services.ray_config import init_ray, shutdown_ray


@pytest.fixture(scope="module", autouse=True)
def setup_ray_cluster():
    """Ensure Ray is initialized for testing."""
    if not init_ray():
        pytest.skip("Ray cluster is not available or failed to initialize", allow_module_level=True)
    yield
    shutdown_ray()


@pytest.mark.asyncio
async def test_ray_initialization():
    """Test that Ray initializes successfully and returns status."""
    assert ray.is_initialized()


@pytest.mark.asyncio
async def test_ray_forecasting_pipeline(db_session):
    """Test that forecasting pipeline runs successfully over Ray."""
    trend_id = uuid4()
    trend = Trend(
        id=trend_id,
        topic="Ray Distributed Forecasting Test",
        stage="emerging",
        confidence=0.7,
        metadata_={},
    )
    db_session.add(trend)
    await db_session.commit()

    # Generate at least 15 signals (over 14 required for neural models)
    base_time = datetime.now(timezone.utc) - timedelta(days=10)
    signals = []
    for day in range(10):
        # We need at least 15 signals in total
        for _ in range(2):
            signals.append(
                Signal(
                    id=uuid4(),
                    text="Foresight distributed scaling test with Ray",
                    platform=PlatformType.REDDIT,
                    created_at=base_time + timedelta(days=day),
                    trend_id=trend_id,
                )
            )
    db_session.add_all(signals)
    await db_session.commit()

    mock_factory = MagicMock()
    mock_factory.return_value.__aenter__ = AsyncMock(return_value=db_session)
    mock_factory.return_value.__aexit__ = AsyncMock(return_value=None)

    with patch("app.services.forecasting.async_session_factory", mock_factory):
        res = await forecasting_service.generate_trend_forecast(str(trend_id))
        assert res["status"] == "success"
        assert "predictions" in res
        assert "virality_score" in res
        assert len(res["predictions"]) == 21


@ray.remote
def slow_mock_task():
    import time

    time.sleep(5)
    return "slow_result"


@pytest.mark.asyncio
async def test_ray_timeout_handling():
    """Test that a slow/hanging Ray task triggers the timeout path."""
    ref = slow_mock_task.remote()
    ready, remaining = ray.wait([ref], timeout=0.5)
    assert len(ready) == 0
    assert len(remaining) == 1


@pytest.mark.asyncio
async def test_ray_disabled_fallback(db_session):
    """Test that if Ray is disabled, the forecasting falls back to in-process execution."""
    trend_id = uuid4()
    trend = Trend(
        id=trend_id, topic="Ray Fallback Test", stage="emerging", confidence=0.7, metadata_={}
    )
    db_session.add(trend)
    await db_session.commit()

    # Generate some signals
    base_time = datetime.now(timezone.utc) - timedelta(days=5)
    signals = []
    for day in range(5):
        signals.append(
            Signal(
                id=uuid4(),
                text="Foresight fallback test",
                platform=PlatformType.REDDIT,
                created_at=base_time + timedelta(days=day),
                trend_id=trend_id,
            )
        )
    db_session.add_all(signals)
    await db_session.commit()

    mock_factory = MagicMock()
    mock_factory.return_value.__aenter__ = AsyncMock(return_value=db_session)
    mock_factory.return_value.__aexit__ = AsyncMock(return_value=None)

    # Force ray_initialized check to return False (simulating Ray unavailable)
    with (
        patch("app.services.forecasting.init_ray", return_value=False),
        patch("app.services.forecasting.async_session_factory", mock_factory),
    ):
        res = await forecasting_service.generate_trend_forecast(str(trend_id))
        assert res["status"] == "success"
        assert len(res["predictions"]) == 21
