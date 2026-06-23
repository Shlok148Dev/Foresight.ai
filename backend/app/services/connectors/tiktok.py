import httpx
import logging
import os
from typing import List, Dict, Any
from datetime import datetime, timezone
from app.models.database import PlatformType
from app.services.connectors.base import BaseConnector
from app.services.connectors.registry import register_connector

logger = logging.getLogger("foresight.connectors.tiktok")


@register_connector("tiktok")
class TikTokConnector(BaseConnector):
    """
    TikTok API Connector.

    API LIMITATION NOTE:
    - Official TikTok API access is heavily gated. The Research API (v2) is only granted to
      academic researchers, and standard Developer API requires registered business accounts.
    - If TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET are not set, it skips real fetches.
    """

    def __init__(self) -> None:
        super().__init__(PlatformType.TIKTOK)
        self.client_key = os.getenv("TIKTOK_CLIENT_KEY")
        self.client_secret = os.getenv("TIKTOK_CLIENT_SECRET")

    async def fetch_raw_data(self) -> List[Dict[str, Any]]:
        if not self.client_key or not self.client_secret:
            logger.warning(
                "TikTok API: TIKTOK_CLIENT_KEY or TIKTOK_CLIENT_SECRET is missing. Skipping real fetch."
            )
            return []

        # Official Research API fetch stub / outline
        url = "https://open.tiktokapis.com/v2/research/video/query/"
        headers = {
            "Authorization": f"Bearer {os.getenv('TIKTOK_ACCESS_TOKEN')}",
            "Content-Type": "application/json",
        }
        # Get videos using popular hashtags or search terms
        payload = {
            "query": {
                "and": [
                    {
                        "field_name": "hashtag_name",
                        "operation": "EQ",
                        "field_values": ["technology", "ai"],
                    }
                ]
            },
            "max_results": 10,
        }
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(url, json=payload, headers=headers)
                response.raise_for_status()
                data = response.json()
                return data.get("data", {}).get("videos", [])
        except Exception as e:
            logger.warning(f"TikTok: API request failed: {e}")
            return []

    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        created_at_i = raw_item.get("create_time")
        created_at = (
            datetime.fromtimestamp(created_at_i, tz=timezone.utc)
            if created_at_i
            else datetime.now(timezone.utc)
        )

        return {
            "text": raw_item.get("video_description", ""),
            "platform": self.platform,
            "author": raw_item.get("username"),
            "author_followers": None,
            "url": f"https://www.tiktok.com/@{raw_item.get('username')}/video/{raw_item.get('id')}",
            "language": "en",
            "engagement": {
                "likes": raw_item.get("like_count") or 0,
                "shares": raw_item.get("share_count") or 0,
                "comments": raw_item.get("comment_count") or 0,
                "views": raw_item.get("view_count") or 0,
            },
            "metadata": {"video_id": raw_item.get("id"), "duration": raw_item.get("duration")},
            "created_at": created_at,
        }
