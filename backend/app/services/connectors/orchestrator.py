import asyncio
import logging
import os
from typing import Dict, List, Any
from app.services.connectors.registry import ConnectorRegistry
from app.services.connectors.deduplicator import deduplicator
from app.services.kafka_producer import kafka_producer

logger = logging.getLogger("foresight.orchestrator")

class IngestionPublisher:
    """Publishes signals to Kafka raw-signals topic."""
    async def publish(self, signal: Dict[str, Any]) -> None:
        # Publish to Kafka
        await kafka_producer.publish("raw-signals", signal)

class IngestionOrchestrator:
    """
    Manages and schedules registered source connectors concurrently.
    Runs each connector in its own task loop based on its polling interval.
    """
    def __init__(self) -> None:
        self.publisher = IngestionPublisher()
        self.enabled = os.getenv("ENABLE_INGESTION", "false").lower() in ("true", "1", "yes")
        self._tasks: List[asyncio.Task] = []
        self._running = False

    async def start(self) -> None:
        if not self.enabled:
            logger.info("Ingestion orchestrator is disabled (ENABLE_INGESTION=false).")
            return

        if self._running:
            logger.warning("Ingestion orchestrator is already running.")
            return

        logger.info("Starting Ingestion Orchestrator...")
        self._running = True
        
        # Instantiate connectors from registry
        connectors = ConnectorRegistry.create_instances()
        logger.info(f"Discovered {len(connectors)} registered connectors.")
        
        for connector in connectors:
            task = asyncio.create_task(self._connector_loop(connector))
            self._tasks.append(task)
            
        logger.info("All connector schedules launched.")

    async def stop(self) -> None:
        if not self._running:
            return

        logger.info("Stopping Ingestion Orchestrator...")
        self._running = False
        
        for task in self._tasks:
            task.cancel()
            
        if self._tasks:
            await asyncio.gather(*self._tasks, return_exceptions=True)
            self._tasks.clear()
            
        logger.info("Ingestion Orchestrator stopped.")

    async def _connector_loop(self, connector: Any) -> None:
        """Isolated polling loop for a single connector."""
        logger.info(f"Starting schedule loop for connector {connector.platform.value} (every {connector.polling_interval}s)")
        
        # Initial sleep stagger to prevent API stampede at startup
        await asyncio.sleep(os.getenv("CONNECTOR_STAGGER_SEC", 1.0))
        
        while self._running:
            try:
                stats = await connector.execute_cycle(deduplicator, self.publisher)
                # We could log or push these stats to monitoring
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Unhandled error in connector loop for {connector.platform.value}: {e}", exc_info=True)
            
            # Wait for next interval
            await asyncio.sleep(connector.polling_interval)

# Singleton orchestrator
ingestion_orchestrator = IngestionOrchestrator()
