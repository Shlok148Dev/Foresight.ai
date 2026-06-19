import httpx
import logging
import os
import time
from typing import List, Dict, Any
from datetime import datetime, timezone
from app.models.database import PlatformType
from app.services.connectors.base import BaseConnector
from app.services.connectors.registry import register_connector

logger = logging.getLogger("foresight.connectors.reddit")

@register_connector("reddit")
class RedditConnector(BaseConnector):
    """
    Reddit Connector with dual authorization strategies.
    Uses official OAuth credentials if set, otherwise falls back to public
    subreddit .json endpoints (with appropriate User-Agent styling).
    """
    def __init__(self) -> None:
        super().__init__(PlatformType.REDDIT)
        self.subreddits = self._get_env_list("SUBREDDITS", ["technology", "artificial", "startups", "programming"])
        self.client_id = os.getenv("REDDIT_CLIENT_ID")
        self.client_secret = os.getenv("REDDIT_CLIENT_SECRET")
        self.state_cursor = str(int(time.time() - 3600))  # Created UTC timestamp cursor

    def _get_env_list(self, key: str, default: List[str]) -> List[str]:
        val = os.getenv(f"REDDIT_{key}")
        if val:
            return [s.strip() for s in val.split(",")]
        return default

    async def fetch_raw_data(self) -> List[Dict[str, Any]]:
        results = []
        user_agent = "ForesightTrendIntelligence/0.3.0 (by /u/shlok148)"
        
        # Determine strategy
        if self.client_id and self.client_secret:
            logger.info("Reddit: Using official authenticated client credentials flow.")
            results = await self._fetch_via_oauth(user_agent)
        else:
            logger.info("Reddit: No API credentials found. Falling back to public subreddit feeds.")
            results = await self._fetch_via_public_feeds(user_agent)
            
        # Update cursor
        if results:
            max_created = max(float(item.get("created_utc", 0)) for item in results)
            self.state_cursor = str(int(max_created))
            
        return results

    async def _fetch_via_oauth(self, user_agent: str) -> List[Dict[str, Any]]:
        # Fetch using client credentials token
        async with httpx.AsyncClient(timeout=10.0) as client:
            token_response = await client.post(
                "https://www.reddit.com/api/v1/access_token",
                auth=(self.client_id, self.client_secret),
                data={"grant_type": "client_credentials"},
                headers={"User-Agent": user_agent}
            )
            token_response.raise_for_status()
            token = token_response.json().get("access_token")
            
            headers = {"Authorization": f"bearer {token}", "User-Agent": user_agent}
            posts = []
            for sub in self.subreddits:
                url = f"https://oauth.reddit.com/r/{sub}/new?limit=10"
                response = await client.get(url, headers=headers)
                response.raise_for_status()
                data = response.json()
                children = data.get("data", {}).get("children", [])
                for child in children:
                    posts.append(child.get("data", {}))
            return posts

    async def _fetch_via_public_feeds(self, user_agent: str) -> List[Dict[str, Any]]:
        posts = []
        async with httpx.AsyncClient(timeout=10.0) as client:
            headers = {"User-Agent": user_agent}
            for sub in self.subreddits:
                url = f"https://www.reddit.com/r/{sub}/new.json?limit=10"
                try:
                    response = await client.get(url, headers=headers)
                    if response.status_code == 429:
                        logger.warning(f"Reddit public scraper throttled (429) for r/{sub}")
                        continue
                    response.raise_for_status()
                    data = response.json()
                    children = data.get("data", {}).get("children", [])
                    for child in children:
                        post_data = child.get("data", {})
                        # Filter by timestamp cursor
                        if float(post_data.get("created_utc", 0)) > float(self.state_cursor):
                            posts.append(post_data)
                except Exception as e:
                    logger.warning(f"Reddit public fetch failed for r/{sub}: {e}")
        return posts

    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        created_utc = raw_item.get("created_utc")
        created_at = (
            datetime.fromtimestamp(created_utc, tz=timezone.utc)
            if created_utc
            else datetime.now(timezone.utc)
        )
        
        engagement = {
            "likes": raw_item.get("score") or 0,
            "shares": 0,
            "comments": raw_item.get("num_comments") or 0,
            "views": 0
        }
        
        return {
            "text": f"{raw_item.get('title', '')}\n{raw_item.get('selftext', '')}".strip(),
            "platform": self.platform,
            "author": raw_item.get("author"),
            "author_followers": None,
            "url": f"https://www.reddit.com{raw_item.get('permalink')}",
            "language": "en",
            "engagement": engagement,
            "metadata": {
                "id": raw_item.get("id"),
                "subreddit": raw_item.get("subreddit"),
                "upvote_ratio": raw_item.get("upvote_ratio")
            },
            "created_at": created_at
        }
