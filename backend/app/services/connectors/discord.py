import httpx
import logging
import os
from typing import List, Dict, Any
from datetime import datetime, timezone
from app.models.database import PlatformType
from app.services.connectors.base import BaseConnector
from app.services.connectors.registry import register_connector

logger = logging.getLogger("foresight.connectors.discord")

@register_connector("discord")
class DiscordConnector(BaseConnector):
    """
    Discord Channel Message Connector.
    
    API LIMITATION NOTE:
    - Discord is a private chat service. This connector cannot perform global search.
    - Requires a Discord Bot token authorized with read permissions on target servers/channels.
    - Reads from a comma-separated list of channel IDs configured in DISCORD_CHANNEL_IDS.
    """
    def __init__(self) -> None:
        super().__init__(PlatformType.DISCORD)
        self.bot_token = os.getenv("DISCORD_BOT_TOKEN")
        self.channel_ids = self._get_env_list("CHANNEL_IDS", [])
        self.state_cursors: Dict[str, str] = {} # maps channel_id -> last_message_id

    def _get_env_list(self, key: str, default: List[str]) -> List[str]:
        val = os.getenv(f"DISCORD_{key}")
        if val:
            return [s.strip() for s in val.split(",")]
        return default

    async def fetch_raw_data(self) -> List[Dict[str, Any]]:
        if not self.bot_token or not self.channel_ids:
            logger.warning("Discord: DISCORD_BOT_TOKEN or DISCORD_CHANNEL_IDS is not configured. Skipping real fetch.")
            return []
            
        headers = {"Authorization": f"Bot {self.bot_token}"}
        all_messages = []
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            for channel_id in self.channel_ids:
                url = f"https://discord.com/api/v10/channels/{channel_id}/messages"
                params = {"limit": 10}
                
                # Fetch messages after the last seen message cursor
                if channel_id in self.state_cursors:
                    params["after"] = self.state_cursors[channel_id]
                    
                try:
                    response = await client.get(url, headers=headers, params=params)
                    response.raise_for_status()
                    messages = response.json()
                    
                    if messages:
                        # Discord returns newest messages first, but parameter "after" works chronologically.
                        # Update cursor to the newest message ID
                        newest_msg = messages[0] # first item in the list is newest
                        self.state_cursors[channel_id] = newest_msg["id"]
                        
                        for msg in messages:
                            msg["channel_id"] = channel_id # preserve channel ID metadata
                            all_messages.append(msg)
                except Exception as e:
                    logger.warning(f"Discord: Failed to fetch messages for channel {channel_id}: {e}")
                    
        return all_messages

    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        timestamp_str = raw_item.get("timestamp")
        created_at = (
            datetime.fromisoformat(timestamp_str)
            if timestamp_str
            else datetime.now(timezone.utc)
        )
        
        author = raw_item.get("author", {})
        author_username = f"{author.get('username')}#{author.get('discriminator', '0000')}"
        
        return {
            "text": raw_item.get("content", ""),
            "platform": self.platform,
            "author": author_username,
            "author_followers": None,
            "url": f"https://discord.com/channels/{raw_item.get('guild_id', '@me')}/{raw_item.get('channel_id')}/{raw_item.get('id')}",
            "language": "en",
            "engagement": {
                "likes": len(raw_item.get("reactions") or []),
                "shares": 0,
                "comments": 0,
                "views": 0
            },
            "metadata": {
                "message_id": raw_item.get("id"),
                "channel_id": raw_item.get("channel_id"),
                "attachments_count": len(raw_item.get("attachments") or [])
            },
            "created_at": created_at
        }
