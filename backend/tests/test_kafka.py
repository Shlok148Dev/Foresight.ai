import pytest
from unittest.mock import AsyncMock, patch
from datetime import datetime
from app.schemas.kafka_events import SignalIngested, SignalProcessed
from app.services.kafka_producer import KafkaProducerService
from app.services.kafka_consumer import BaseConsumer

class DummyConsumer(BaseConsumer):
    def __init__(self):
        super().__init__("test-topic")
        self.received = []

    async def process_message(self, message):
        self.received.append(message)


def test_kafka_event_schemas():
    # Test SignalIngested schema
    ingested = SignalIngested(
        signal_id="sig-123",
        text="Quantum computing breakthrough",
        platform="twitter"
    )
    data = ingested.model_dump()
    assert data["signal_id"] == "sig-123"
    assert data["text"] == "Quantum computing breakthrough"
    assert data["platform"] == "twitter"
    assert isinstance(ingested.timestamp, datetime)

    # Test SignalProcessed schema
    processed = SignalProcessed(
        signal_id="sig-123",
        detection_id="det-456",
        category="Tech"
    )
    p_data = processed.model_dump()
    assert p_data["signal_id"] == "sig-123"
    assert p_data["detection_id"] == "det-456"
    assert p_data["category"] == "Tech"
    assert isinstance(processed.processed_at, datetime)


@pytest.mark.asyncio
async def test_producer_disabled():
    with patch.dict("os.environ", {"KAFKA_ENABLED": "false"}):
        producer = KafkaProducerService()
        await producer.start()
        assert producer.enabled is False
        assert producer._producer is None

        # Should not raise exception
        await producer.publish("test-topic", {"data": "test"})
        await producer.stop()


@pytest.mark.asyncio
async def test_producer_graceful_degradation():
    with patch.dict("os.environ", {"KAFKA_ENABLED": "true", "KAFKA_BOOTSTRAP_SERVERS": "invalid_host:9092"}):
        producer = KafkaProducerService()
        # Mock AIOKafkaProducer start to fail
        with patch("app.services.kafka_producer.AIOKafkaProducer", side_effect=Exception("Connection failed")):
            await producer.start()
            assert producer.enabled is True
            assert producer._producer is None

            # Should degrade gracefully and not throw errors on publish
            await producer.publish("test-topic", {"data": "test"})
            await producer.stop()


@pytest.mark.asyncio
async def test_consumer_disabled():
    with patch.dict("os.environ", {"KAFKA_ENABLED": "false"}):
        consumer = DummyConsumer()
        await consumer.start()
        assert consumer.enabled is False
        assert consumer._consumer is None
        await consumer.stop()
