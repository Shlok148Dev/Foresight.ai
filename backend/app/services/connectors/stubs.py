import logging
from typing import List, Dict, Any
from app.models.database import PlatformType
from app.services.connectors.base import BaseConnector
from app.services.connectors.registry import register_connector

logger = logging.getLogger("foresight.connectors.stubs")


class StubConnector(BaseConnector):
    """Base stub connector that immediately returns empty results."""

    async def fetch_raw_data(self) -> List[Dict[str, Any]]:
        logger.debug(
            f"StubConnector: Polling stub for platform {self.platform.value} (Awaiting implementation)"
        )
        return []

    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        return {}


# 1. Telegram
@register_connector("telegram_stub")
class TelegramStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.TELEGRAM)


# 2. GitHub
@register_connector("github_stub")
class GitHubStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.GITHUB)


# 3. Substack
@register_connector("substack_stub")
class SubstackStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.SUBSTACK)


# 4. LinkedIn
@register_connector("linkedin_stub")
class LinkedInStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER)
        self.platform_name = "linkedin"


# 5. Medium
@register_connector("medium_stub")
class MediumStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER)
        self.platform_name = "medium"


# 6. DevTo
@register_connector("devto_stub")
class DevToStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER)
        self.platform_name = "devto"


# 7. StackOverflow
@register_connector("stackoverflow_stub")
class StackOverflowStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER)
        self.platform_name = "stackoverflow"


# 8. GoogleTrends
@register_connector("googletrends_stub")
class GoogleTrendsStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER)
        self.platform_name = "googletrends"


# 9. Twitch
@register_connector("twitch_stub")
class TwitchStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER)
        self.platform_name = "twitch"


# 10. Spotify (Podcasts)
@register_connector("spotify_stub")
class SpotifyStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER)
        self.platform_name = "spotify"


# 11. ApplePodcasts
@register_connector("applepodcasts_stub")
class ApplePodcastsStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER)
        self.platform_name = "applepodcasts"


# 12. Steam
@register_connector("steam_stub")
class SteamStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER)
        self.platform_name = "steam"


# 13. Quora
@register_connector("quora_stub")
class QuoraStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER)
        self.platform_name = "quora"


# 14. Kaggle
@register_connector("kaggle_stub")
class KaggleStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER)
        self.platform_name = "kaggle"


# 15. HuggingFace
@register_connector("huggingface_stub")
class HuggingFaceStubConnector(StubConnector):
    def __init__(self) -> None:
        super().__init__(PlatformType.OTHER)
        self.platform_name = "huggingface"
