import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from app.models.database import PlatformType
from app.services.connectors.youtube import YouTubeConnector
from app.services.connectors.tiktok import TikTokConnector
from app.services.connectors.producthunt import ProductHuntConnector

@pytest.mark.asyncio
async def test_youtube_connector_normalize():
    conn = YouTubeConnector()
    sample_video = {
        "id": "vid123",
        "snippet": {
            "title": "Quantum Computing 101",
            "description": "Understanding qubits and superposition",
            "channelTitle": "Physics Channel",
            "publishedAt": "2026-06-20T00:00:00Z",
            "defaultLanguage": "en"
        },
        "statistics": {
            "likeCount": "5000",
            "commentCount": "120",
            "viewCount": "100000"
        }
    }
    
    normalized = conn.normalize(sample_video)
    assert normalized["platform"] == PlatformType.YOUTUBE
    assert "Quantum Computing 101" in normalized["text"]
    assert normalized["author"] == "Physics Channel"
    assert normalized["engagement"]["likes"] == 5000
    assert normalized["engagement"]["views"] == 100000

@pytest.mark.asyncio
async def test_tiktok_connector_normalize():
    conn = TikTokConnector()
    sample_tiktok = {
        "id": "tiktok456",
        "video_description": "Check out this AI writing assistant!",
        "username": "coder_tiktok",
        "create_time": 1700000000,
        "like_count": 800,
        "comment_count": 15,
        "share_count": 5,
        "view_count": 10000,
        "duration": 60
    }
    
    normalized = conn.normalize(sample_tiktok)
    assert normalized["platform"] == PlatformType.TIKTOK
    assert "coder_tiktok" in normalized["author"]
    assert normalized["engagement"]["likes"] == 800
    assert normalized["url"] == "https://www.tiktok.com/@coder_tiktok/video/tiktok456"

@pytest.mark.asyncio
async def test_producthunt_connector_normalize():
    conn = ProductHuntConnector()
    sample_post = {
        "id": "ph789",
        "name": "Foresight.ai",
        "tagline": "AI trend predictions before they happen",
        "description": "Clustering signals from 50+ sources using graph neural networks.",
        "votesCount": 420,
        "commentsCount": 35,
        "url": "https://www.producthunt.com/posts/foresight-ai",
        "createdAt": "2026-06-20T00:00:00Z",
        "user": {"name": "Shlok Tiwari"}
    }
    
    normalized = conn.normalize(sample_post)
    assert normalized["platform"] == PlatformType.OTHER
    assert "Shlok Tiwari" in normalized["author"]
    assert normalized["engagement"]["likes"] == 420
    assert normalized["metadata"]["name"] == "Foresight.ai"
