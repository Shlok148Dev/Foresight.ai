import pytest
import asyncio
from unittest.mock import AsyncMock, MagicMock
from app.models.database import PlatformType
from app.services.connectors.base import BaseConnector, CircuitBreakerOpenException
from app.services.connectors.registry import ConnectorRegistry, register_connector
from app.services.connectors.deduplicator import Deduplicator
from app.services.connectors.orchestrator import IngestionOrchestrator

# Sample dummy connector for testing registry and circuit-breaker
@register_connector("dummy_test")
class DummyConnector(BaseConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER)
        self.polling_interval = 0.1
        self.failure_threshold = 2
        self.recovery_timeout = 1.0
        self.mock_fetch = AsyncMock(return_value=[])

    async def fetch_raw_data(self):
        return await self.mock_fetch()

    def normalize(self, raw_item):
        return {
            "text": raw_item.get("title", ""),
            "platform": self.platform,
            "url": raw_item.get("link"),
            "created_at": raw_item.get("ts")
        }

@pytest.mark.asyncio
async def test_connector_registry():
    # Verify our dummy connector is registered
    all_connectors = ConnectorRegistry.get_all_connectors()
    assert "dummy_test" in all_connectors
    assert all_connectors["dummy_test"] == DummyConnector
    
    instances = ConnectorRegistry.create_instances()
    assert any(isinstance(inst, DummyConnector) for inst in instances)

@pytest.mark.asyncio
async def test_deduplicator_in_memory():
    # Force use of in-memory deduplicator by passing no redis URL (or mock it)
    dedup = Deduplicator(ttl_seconds=5)
    
    sig1 = {"text": "Hello world", "url": "http://test.com/1"}
    sig2 = {"text": "Hello world", "url": "http://test.com/1"}
    sig3 = {"text": "Different text", "url": "http://test.com/2"}
    
    # First check: should be unique
    assert await dedup.is_duplicate(sig1) is False
    # Second check with same text: duplicate
    assert await dedup.is_duplicate(sig2) is True
    # Check with different content: unique
    assert await dedup.is_duplicate(sig3) is False

@pytest.mark.asyncio
async def test_circuit_breaker():
    conn = DummyConnector()
    conn.mock_fetch.side_effect = Exception("API error")
    
    dedup = MagicMock()
    pub = MagicMock()
    
    # Trigger first failure (which does 3 retry attempts under the hood)
    res1 = await conn.execute_cycle(dedup, pub)
    assert res1["status"] == "failed"
    assert conn.failure_count == 3
    
    # Next call should be blocked immediately because failure_count (3) >= threshold (2)
    res2 = await conn.execute_cycle(dedup, pub)
    assert res2["status"] == "circuit_open"
    assert "Circuit breaker for platform other is OPEN" in res2["error"]
