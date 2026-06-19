import httpx
import logging
import os
from typing import List, Dict, Any
from datetime import datetime, timezone
from app.models.database import PlatformType
from app.services.connectors.base import BaseConnector
from app.services.connectors.registry import register_connector

logger = logging.getLogger("foresight.connectors.youtube")

@register_connector("youtube")
class YouTubeConnector(BaseConnector):
    """
    YouTube Data API v3 Connector.
    Polls the most popular Science & Technology (category 28) videos in the US region.
    """
    def __init__(self) -> None:
        super().__init__(PlatformType.YOUTUBE)
        self.api_key = os.getenv("YOUTUBE_API_KEY")
        self.region_code = os.getenv("YOUTUBE_REGION_CODE", "US")
        self.category_id = os.getenv("YOUTUBE_CATEGORY_ID", "28") # 28 = Science & Technology

    async def fetch_raw_data(self) -> List[Dict[str, Any]]:
        if not self.api_key:
            logger.warning("YouTube: YOUTUBE_API_KEY is missing. Skipping real fetch.")
            return []
            
        url = "https://www.googleapis.com/youtube/v3/videos"
        params = {
            "part": "snippet,statistics",
            "chart": "mostPopular",
            "videoCategoryId": self.category_id,
            "regionCode": self.region_code,
            "maxResults": 10,
            "key": self.api_key
        }
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            data = response.json()
            return data.get("items", [])

    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        snippet = raw_item.get("snippet", {})
        statistics = raw_item.get("statistics", {})
        
        published_at_str = snippet.get("publishedAt")
        created_at = (
            datetime.fromisoformat(published_at_str.replace("Z", "+00:00"))
            if published_at_str
            else datetime.now(timezone.utc)
        )
        
        engagement = {
            "likes": int(statistics.get("likeCount") or 0),
            "shares": 0,
            "comments": int(statistics.get("commentCount") or 0),
            "views": int(statistics.get("viewCount") or 0)
        }
        
        text = f"{snippet.get('title', '')}\n{snippet.get('description', '')}"
        
        return {
            "text": text.strip(),
            "platform": self.platform,
            "author": snippet.get("channelTitle"),
            "author_followers": None,
            "url": f"https://www.youtube.com/watch?v={raw_item.get('id')}",
            "language": snippet.get("defaultLanguage", "en"),
            "engagement": engagement,
            "metadata": {
                "video_id": raw_item.get("id"),
                "channel_id": snippet.get("channelId"),
                "category_id": self.category_id
            },
            "created_at": created_at
        }
