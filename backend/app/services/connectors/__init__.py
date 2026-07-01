# Import all connectors to trigger self-registration
from app.services.connectors import (
    discord,
    hackernews,
    producthunt,
    reddit,
    stubs,
    tiktok,
    twitter,
    youtube,
)
from app.services.connectors.base import BaseConnector
from app.services.connectors.deduplicator import deduplicator
from app.services.connectors.registry import ConnectorRegistry, register_connector
