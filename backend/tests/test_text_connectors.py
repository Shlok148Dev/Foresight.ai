from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.models.database import PlatformType
from app.services.connectors.discord import DiscordConnector
from app.services.connectors.hackernews import HackerNewsConnector
from app.services.connectors.reddit import RedditConnector
from app.services.connectors.twitter import TwitterConnector


@pytest.mark.asyncio
async def test_hackernews_connector_normalize():
    conn = HackerNewsConnector()
    sample_hit = {
        "title": "Foresight Ingestion works",
        "story_text": "Building a custom AI startup platform",
        "author": "shlok",
        "points": 45,
        "num_comments": 12,
        "objectID": "12345",
        "created_at_i": 1700000000,
    }

    normalized = conn.normalize(sample_hit)
    assert normalized["platform"] == PlatformType.HACKERNEWS
    assert "Foresight Ingestion works" in normalized["text"]
    assert normalized["author"] == "shlok"
    assert normalized["engagement"]["likes"] == 45
    assert normalized["engagement"]["comments"] == 12
    assert normalized["url"] == "https://news.ycombinator.com/item?id=12345"


@pytest.mark.asyncio
async def test_reddit_public_feed_fallback():
    conn = RedditConnector()
    # Mock public feed fetch returning raw Reddit schema
    sample_reddit_post = {
        "title": "New AI models released",
        "selftext": "Check out this deep learning framework.",
        "author": "reddit_user",
        "score": 100,
        "num_comments": 25,
        "permalink": "/r/artificial/comments/abc/new_ai_models",
        "id": "abc",
        "subreddit": "artificial",
        "upvote_ratio": 0.95,
        "created_utc": 1700001000,
    }

    normalized = conn.normalize(sample_reddit_post)
    assert normalized["platform"] == PlatformType.REDDIT
    assert "New AI models released" in normalized["text"]
    assert normalized["engagement"]["likes"] == 100
    assert normalized["engagement"]["comments"] == 25
    assert normalized["url"] == "https://www.reddit.com/r/artificial/comments/abc/new_ai_models"


@pytest.mark.asyncio
@patch("httpx.AsyncClient.get")
async def test_twitter_connector_empty_handling(mock_get):
    # Set token to enable real path logic check
    with patch.dict("os.environ", {"TWITTER_BEARER_TOKEN": "test_token"}):
        conn = TwitterConnector()
        mock_response = AsyncMock()
        mock_response.json = MagicMock(return_value={"data": [], "meta": {"newest_id": None}})
        mock_response.raise_for_status = MagicMock()
        mock_get.return_value = mock_response

        raw_data = await conn.fetch_raw_data()
        assert raw_data == []


@pytest.mark.asyncio
@patch("httpx.AsyncClient.get")
async def test_discord_connector_multiple_channels(mock_get):
    with patch.dict(
        "os.environ", {"DISCORD_BOT_TOKEN": "bot_token", "DISCORD_CHANNEL_IDS": "111,222"}
    ):
        conn = DiscordConnector()

        # Mock responses
        mock_response = AsyncMock()
        mock_response.json = MagicMock(
            side_effect=[
                [
                    {
                        "id": "msg1",
                        "content": "Hello",
                        "timestamp": "2026-06-20T01:00:00+00:00",
                        "author": {"username": "user1"},
                    }
                ],
                [
                    {
                        "id": "msg2",
                        "content": "World",
                        "timestamp": "2026-06-20T01:05:00+00:00",
                        "author": {"username": "user2"},
                    }
                ],
            ]
        )
        mock_response.raise_for_status = MagicMock()
        mock_get.return_value = mock_response

        raw_data = await conn.fetch_raw_data()
        assert len(raw_data) == 2
        assert raw_data[0]["content"] == "Hello"
        assert raw_data[1]["content"] == "World"
        assert conn.state_cursors["111"] == "msg1"
        assert conn.state_cursors["222"] == "msg2"
