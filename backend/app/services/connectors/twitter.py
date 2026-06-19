import httpx
import logging
import os
from typing import List, Dict, Any
from datetime import datetime, timezone
from app.models.database import PlatformType
from app.services.connectors.base import BaseConnector
from app.services.connectors.registry import register_connector

logger = logging.getLogger("foresight.connectors.twitter")

@register_connector("twitter")
class TwitterConnector(BaseConnector):
    """
    Twitter/X API v2 Connector.
    
    API TIER NOTE:
    - Assumes Shlok has basic or pro API access, as the Free tier does not support
      unconstrained search endpoints.
    - If TWITTER_BEARER_TOKEN is missing, logs a warning and gracefully returns empty
      results to prevent service degradation in standard local development contexts.
    """
    def __init__(self) -> None:
        super().__init__(PlatformType.TWITTER)
        self.bearer_token = os.getenv("TWITTER_BEARER_TOKEN")
        self.search_query = os.getenv("TWITTER_SEARCH_QUERY", "(AI OR tech OR startups OR LLM) lang:en -is:retweet")
        self.state_cursor = None # stores 'since_id' of last fetched tweet

    async def fetch_raw_data(self) -> List[Dict[str, Any]]:
        if not self.bearer_token:
            logger.warning("Twitter/X API: TWITTER_BEARER_TOKEN is missing. Skipping real fetch.")
            return []
            
        url = "https://api.twitter.com/2/tweets/search/recent"
        params = {
            "query": self.search_query,
            "max_results": 10,
            "tweet.fields": "created_at,public_metrics,author_id,lang"
        }
        if self.state_cursor:
            params["since_id"] = self.state_cursor
            
        headers = {"Authorization": f"Bearer {self.bearer_token}"}
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, params=params, headers=headers)
            response.raise_for_status()
            
            data = response.json()
            tweets = data.get("data", [])
            meta = data.get("meta", {})
            
            if meta.get("newest_id"):
                self.state_cursor = meta["newest_id"]
                logger.debug(f"Twitter: Updated cursor to {self.state_cursor}")
                
            return tweets

    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        created_at_str = raw_item.get("created_at")
        created_at = (
            datetime.fromisoformat(created_at_str.replace("Z", "+00:00"))
            if created_at_str
            else datetime.now(timezone.utc)
        )
        
        metrics = raw_item.get("public_metrics", {})
        engagement = {
            "likes": metrics.get("like_count") or 0,
            "shares": metrics.get("retweet_count") or 0,
            "comments": metrics.get("reply_count") or 0,
            "views": metrics.get("impression_count") or 0
        }
        
        return {
            "text": raw_item.get("text", ""),
            "platform": self.platform,
            "author": raw_item.get("author_id"),
            "author_followers": None,
            "url": f"https://x.com/user/status/{raw_item.get('id')}",
            "language": raw_item.get("lang", "en"),
            "engagement": engagement,
            "metadata": {
                "tweet_id": raw_item.get("id"),
                "quote_count": metrics.get("quote_count")
            },
            "created_at": created_at
        }
