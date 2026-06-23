from typing import Dict, Type, List
from app.services.connectors.base import BaseConnector


class ConnectorRegistry:
    """Registry pattern to track, self-register, and discover connectors."""

    _registry: Dict[str, Type[BaseConnector]] = {}

    @classmethod
    def register(cls, name: str):
        """Decorator to register a connector class by name."""

        def decorator(subclass: Type[BaseConnector]):
            cls._registry[name] = subclass
            return subclass

        return decorator

    @classmethod
    def get_connector_class(cls, name: str) -> Type[BaseConnector]:
        """Gets a connector class by name."""
        return cls._registry[name]

    @classmethod
    def get_all_connectors(cls) -> Dict[str, Type[BaseConnector]]:
        """Returns all registered connectors."""
        return cls._registry

    @classmethod
    def create_instances(cls) -> List[BaseConnector]:
        """Creates instances of all registered connectors."""
        instances = []
        for name, connector_cls in cls._registry.items():
            try:
                instances.append(connector_cls())
            except Exception as e:
                import logging

                logging.getLogger("foresight.connectors").error(
                    f"Failed to instantiate connector {name}: {e}"
                )
        return instances


# Singleton registry helper
register_connector = ConnectorRegistry.register
