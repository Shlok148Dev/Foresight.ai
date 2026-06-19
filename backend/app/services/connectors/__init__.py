from app.services.connectors.registry import ConnectorRegistry, register_connector
from app.services.connectors.base import BaseConnector
from app.services.connectors.deduplicator import deduplicator

# Import all connectors to trigger self-registration
from app.services.connectors import (
    hackernews,
    reddit,
    twitter,
    discord,
    youtube,
    tiktok,
    producthunt,
    stubs,
)
