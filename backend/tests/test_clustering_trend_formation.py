import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from uuid import uuid4
from datetime import datetime, timezone
from sqlalchemy.future import select

from app.models.database import Signal, Trend, PlatformType
from app.services.detection import run_detection_pipeline

@pytest.mark.asyncio
async def test_clustering_and_trend_formation(db_session):
    # Ingest 3 similar signals to form a cluster
    sig1 = Signal(
        id=uuid4(),
        text="quantum computing qubits breakthrough technology physics super",
        platform=PlatformType.REDDIT,
        created_at=datetime.now(timezone.utc)
    )
    sig2 = Signal(
        id=uuid4(),
        text="quantum computing qubits breakthrough technology physics super",
        platform=PlatformType.TWITTER,
        created_at=datetime.now(timezone.utc)
    )
    sig3 = Signal(
        id=uuid4(),
        text="quantum computing qubits breakthrough technology physics super",
        platform=PlatformType.HACKERNEWS,
        created_at=datetime.now(timezone.utc)
    )
    # A distant signal that should be classified as noise
    sig4 = Signal(
        id=uuid4(),
        text="cooking delicious pizza recipes cheese baking food gourmet",
        platform=PlatformType.TWITTER,
        created_at=datetime.now(timezone.utc)
    )
    
    db_session.add_all([sig1, sig2, sig3, sig4])
    await db_session.commit()

    # Mock the LLM analyzer choice to return a clean trend name
    mock_analyzer = AsyncMock()
    mock_analyzer.analyze_trend.return_value = {
        "trend_name": "Quantum Computing Qubits",
        "confidence": 88,
        "stage": "emerging",
        "velocity": "moderate",
        "forecast": "Expected to spike next week"
    }

    mock_ws = AsyncMock()

    with patch("app.services.llm_orchestration.trend_analyzer", mock_analyzer), \
         patch("app.api.websocket.manager.broadcast", mock_ws):
         
        trends = await run_detection_pipeline(db_session, window_hours=24, eps=0.9, min_samples=2)
        
        # Verify a trend was created
        assert len(trends) == 1
        trend = trends[0]
        assert trend.topic == "Quantum Computing Qubits"
        
        # Verify the 3 quantum signals were assigned to the trend, and the food signal was not
        res = await db_session.execute(select(Signal).where(Signal.trend_id == trend.id))
        assigned_signals = res.scalars().all()
        assert len(assigned_signals) == 3
        assigned_ids = [s.id for s in assigned_signals]
        assert sig1.id in assigned_ids
        assert sig2.id in assigned_ids
        assert sig3.id in assigned_ids
        assert sig4.id not in assigned_ids
        
        # Verify LLM analyzer was called
        mock_analyzer.analyze_trend.assert_called_once()
        
        # Verify WebSocket broadcast was triggered
        assert mock_ws.call_count >= 1
