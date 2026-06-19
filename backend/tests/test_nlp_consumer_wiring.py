import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from uuid import uuid4
from sqlalchemy.future import select

from app.models.database import Signal, FailedSignal, PlatformType
from app.services.kafka_consumer import SignalConsumer
from app.services.embeddings import faiss_index_service

@pytest.mark.asyncio
async def test_signal_consumer_pipeline_success(db_session):
    # Setup: Create a raw signal in the DB first (since consumer looks it up)
    sig_id = uuid4()
    signal = Signal(
        id=sig_id,
        text="A very exciting tech breakthrough in artificial intelligence occurred today!",
        platform=PlatformType.REDDIT,
        author="ai_watcher",
        url="http://test.com/ai"
    )
    db_session.add(signal)
    await db_session.commit()

    # Capture initial FAISS index size
    initial_faiss_size = len(faiss_index_service.signals)

    # Patch async_session_factory to return a mock session factory yielding our db_session
    mock_factory = MagicMock()
    mock_factory.return_value.__aenter__ = AsyncMock(return_value=db_session)
    mock_factory.return_value.__aexit__ = AsyncMock(return_value=None)

    with patch("app.services.kafka_consumer.async_session_factory", mock_factory):
        consumer = SignalConsumer()
        
        message = {
            "signal_id": str(sig_id),
            "text": signal.text,
            "platform": signal.platform.value
        }
        
        await consumer.process_message(message)
        
        # Verify signal was updated in DB
        res = await db_session.execute(select(Signal).where(Signal.id == sig_id))
        updated_sig = res.scalar_one()
        
        assert updated_sig.sentiment == "positive"
        assert updated_sig.category == "tech"
        assert len(updated_sig.embedding) == 384
        assert "breakthrough" in updated_sig.keywords
        
        # Verify FAISS index size increased
        assert len(faiss_index_service.signals) == initial_faiss_size + 1
        assert faiss_index_service.signals[-1]["id"] == str(sig_id)

@pytest.mark.asyncio
async def test_signal_consumer_pipeline_dlq_malformed(db_session):
    mock_factory = MagicMock()
    mock_factory.return_value.__aenter__ = AsyncMock(return_value=db_session)
    mock_factory.return_value.__aexit__ = AsyncMock(return_value=None)

    with patch("app.services.kafka_consumer.async_session_factory", mock_factory):
        consumer = SignalConsumer()
        
        # Malformed message (missing text/platform)
        message = {
            "signal_id": str(uuid4())
        }
        
        await consumer.process_message(message)
        
        # Verify a failed signal record was created in the DLQ table
        res = await db_session.execute(select(FailedSignal))
        failed_records = res.scalars().all()
        
        assert len(failed_records) == 1
        assert "Missing required fields" in failed_records[0].error_message
        assert failed_records[0].raw_message == message
