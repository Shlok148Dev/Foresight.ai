import httpx
import logging
import os
from typing import List, Dict, Any
from datetime import datetime, timezone
from app.models.database import PlatformType
from app.services.connectors.base import BaseConnector
from app.services.connectors.registry import register_connector

logger = logging.getLogger("foresight.connectors.producthunt")

@register_connector("producthunt")
class ProductHuntConnector(BaseConnector):
    """
    Product Hunt API v2 Connector.
    GraphQL query fetching daily top launched tech products.
    """
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER) # Product Hunt maps to OTHER in PlatformType
        self.token = os.getenv("PRODUCTHUNT_DEVELOPER_TOKEN")

    async def fetch_raw_data(self) -> List[Dict[str, Any]]:
        if not self.token:
            logger.warning("Product Hunt: PRODUCTHUNT_DEVELOPER_TOKEN is missing. Skipping real fetch.")
            return []
            
        url = "https://api.producthunt.com/v2/api/graphql"
        headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
        
        query = """
        query {
          posts(first: 10, order: NEWEST) {
            edges {
              node {
                id
                name
                tagline
                description
                votesCount
                commentsCount
                url
                createdAt
                user {
                  name
                }
              }
            }
          }
        }
        """
        
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(url, json={"query": query}, headers=headers)
                response.raise_for_status()
                data = response.json()
                edges = data.get("data", {}).get("posts", {}).get("edges", [])
                return [edge.get("node") for edge in edges if edge.get("node")]
        except Exception as e:
            logger.warning(f"Product Hunt: Failed to fetch trending posts: {e}")
            return []

    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        created_at_str = raw_item.get("createdAt")
        created_at = (
            datetime.fromisoformat(created_at_str.replace("Z", "+00:00"))
            if created_at_str
            else datetime.now(timezone.utc)
        )
        
        engagement = {
            "likes": raw_item.get("votesCount") or 0,
            "shares": 0,
            "comments": raw_item.get("commentsCount") or 0,
            "views": 0
        }
        
        text = f"{raw_item.get('name')} - {raw_item.get('tagline')}\n{raw_item.get('description', '')}"
        
        return {
            "text": text.strip(),
            "platform": self.platform,
            "author": raw_item.get("user", {}).get("name") if raw_item.get("user") else "Unknown",
            "author_followers": None,
            "url": raw_item.get("url"),
            "language": "en",
            "engagement": engagement,
            "metadata": {
                "post_id": raw_item.get("id"),
                "name": raw_item.get("name")
            },
            "created_at": created_at
        }
