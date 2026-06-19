import httpx
import logging
import time
from typing import List, Dict, Any
from datetime import datetime, timezone
from app.models.database import PlatformType
from app.services.connectors.base import BaseConnector
from app.services.connectors.registry import register_connector

logger = logging.getLogger("foresight.connectors.hackernews")

@register_connector("hackernews")
class HackerNewsConnector(BaseConnector):
    """
    HackerNews Connector utilizing the Algolia HN Search API.
    Does not require authentication. Tracks new submissions via timestamp cursor.
    """
    def __init__(self) -> None:
        super().__init__(PlatformType.HACKERNEWS)
        # Default cursor: start fetching stories from 1 hour ago
        self.state_cursor = str(int(time.time() - 3600))
        self.limit = self._get_env_int("LIMIT", 20)

    async def fetch_raw_data(self) -> List[Dict[str, Any]]:
        url = f"https://hn.algolia.com/api/v1/search_by_date?tags=story&numericFilters=created_at_i>{self.state_cursor}&hitsPerPage={self.limit}"
        logger.info(f"HN: Fetching stories since timestamp {self.state_cursor}")
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url)
            response.raise_for_status()
            data = response.json()
            hits = data.get("hits", [])
            
            # Update cursor to the latest story's timestamp if any hits found
            if hits:
                max_ts = max(int(hit.get("created_at_i", 0)) for hit in hits)
                self.state_cursor = str(max_ts)
                logger.debug(f"HN: Updated state cursor to {self.state_cursor}")
                
            return hits

    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        created_at_i = raw_item.get("created_at_i")
        created_at = (
            datetime.fromtimestamp(created_at_i, tz=timezone.utc)
            if created_at_i
            else datetime.now(timezone.utc)
        )
        
        engagement = {
            "likes": raw_item.get("points") or 0,
            "shares": 0,
            "comments": raw_item.get("num_comments") or 0,
            "views": 0
        }
        
        return {
            "text": f"{raw_item.get('title', '')} {raw_item.get('story_text', '')}".strip(),
            "platform": self.platform,
            "author": raw_item.get("author"),
            "author_followers": None,
            "url": f"https://news.ycombinator.com/item?id={raw_item.get('objectID')}",
            "language": "en",
            "engagement": engagement,
            "metadata": {
                "objectID": raw_item.get("objectID"),
                "points": raw_item.get("points"),
                "num_comments": raw_item.get("num_comments")
            },
            "created_at": created_at
        }
