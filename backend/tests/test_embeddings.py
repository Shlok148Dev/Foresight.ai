"""
Tests for Foresight Semantic Embeddings Service
"""

import pytest
from unittest.mock import patch
from app.services.embeddings import EmbeddingService, FAISSIndexService, embedding_service, faiss_index_service
from app.models.database import Signal, PlatformType

def test_embedding_generation():
    service = EmbeddingService()
    emb = service.generate_embedding("Test signal for Foresight")
    assert isinstance(emb, list)
    assert len(emb) == 384
    assert all(isinstance(x, float) for x in emb)

def test_faiss_index_build_and_search():
    index_service = FAISSIndexService()
    embeddings = [
        [0.1] * 384,
        [0.9] * 384,
        [0.5] * 384,
    ]
    signals = [
        {"id": "1", "text": "Low signal"},
        {"id": "2", "text": "High signal"},
        {"id": "3", "text": "Medium signal"},
    ]
    index_service.build_index(embeddings, signals)
    
    # Search for something close to high signal
    query = [0.85] * 384
    results = index_service.search(query, top_k=2)
    
    assert len(results) > 0
    # First result should be the index 1 (High signal, distance should be smallest)
    assert results[0][0] == 1

def test_find_similar_signals():
    # Set up some dummy data in faiss_index_service
    embeddings = [
        [0.1] * 384,
        [0.9] * 384,
    ]
    signals = [
        {"id": "1", "text": "Low"},
        {"id": "2", "text": "High"},
    ]
    faiss_index_service.build_index(embeddings, signals)
    
    # Search with direct embedding vector
    res = embedding_service.find_similar_signals([0.9] * 384, top_k=1)
    assert len(res) == 1
    assert "distance" in res[0]
    assert res[0]["text"] == "High"

def test_graceful_degradation_missing_dependencies():
    # Mock HAS_ST and HAS_FAISS as False to force fallback paths
    with patch("app.services.embeddings.HAS_ST", False), \
         patch("app.services.embeddings.HAS_FAISS", False):
         
         # Instantiate services under mock conditions
         service = EmbeddingService()
         service.model = None # Force model to be None
         
         emb = service.generate_embedding("Degraded mode test")
         assert isinstance(emb, list)
         assert len(emb) == 384
         assert all(isinstance(x, float) for x in emb)
         
         index_service = FAISSIndexService()
         embeddings = [
             [0.1] * 384,
             [0.9] * 384,
         ]
         signals = [
             {"id": "1", "text": "Low"},
             {"id": "2", "text": "High"},
         ]
         index_service.build_index(embeddings, signals)
         
         # Search
         query = [0.85] * 384
         results = index_service.search(query, top_k=1)
         assert len(results) == 1
         assert results[0][0] == 1  # Should find high index (1)

@pytest.mark.asyncio
async def test_warmup_async(db_session):
    # Add a signal to the test DB session
    signal = Signal(
        text="Warmup test signal",
        platform=PlatformType.TWITTER,
        author="test_author",
    )
    db_session.add(signal)
    await db_session.commit()

    # We patch async_session_factory to return our db_session
    class MockSessionFactory:
        def __init__(self, session):
            self.session = session
        async def __aenter__(self):
            return self.session
        async def __aexit__(self, exc_type, exc_val, exc_tb):
            pass
            
    with patch("app.services.embeddings.async_session_factory", return_value=MockSessionFactory(db_session)):
        await faiss_index_service.warmup()

    # Check that signals have been loaded
    assert len(faiss_index_service.signals) > 0
    assert any(s["text"] == "Warmup test signal" for s in faiss_index_service.signals if s is not None)
