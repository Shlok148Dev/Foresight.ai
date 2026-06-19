import pytest
import app.services.connectors
from app.services.connectors.registry import ConnectorRegistry

@pytest.mark.asyncio
async def test_stub_connectors_execution():
    instances = ConnectorRegistry.create_instances()
    
    # Filter for stubs
    stubs = [inst for inst in instances if "stub" in type(inst).__name__.lower()]
    assert len(stubs) >= 15 # check that we have at least 15 stub connectors registered
    
    for stub in stubs:
        res = await stub.fetch_raw_data()
        assert res == []
        normalized = stub.normalize({})
        assert normalized == {}
