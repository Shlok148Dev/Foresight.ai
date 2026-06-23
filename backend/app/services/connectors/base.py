import abc
import asyncio
import logging
import time
from typing import Any, Dict, List, Optional
from datetime import datetime, timezone
from app.models.database import PlatformType

logger = logging.getLogger("foresight.connectors")


class CircuitBreakerOpenException(Exception):
    """Raised when the circuit breaker is open and blocks API calls."""

    pass


class BaseConnector(abc.ABC):
    """
    Abstract Base Connector that all platform connectors must implement.
    Provides standard retry with exponential backoff, circuit breaker,
    rate limit tracking, state cursor persistence, and structured logging.
    """

    def __init__(self, platform: PlatformType) -> None:
        self.platform = platform

        # Configure limits & intervals (subclasses can customize via env or constructor)
        self.polling_interval = self._get_env_float("POLLING_INTERVAL", 60.0)
        self.rate_limit_budget = self._get_env_int(
            "RATE_LIMIT_BUDGET", 100
        )  # calls allowed per cycle

        # Circuit Breaker state
        self.failure_threshold = self._get_env_int("FAILURE_THRESHOLD", 5)
        self.recovery_timeout = self._get_env_float(
            "RECOVERY_TIMEOUT", 300.0
        )  # cooldown in seconds

        self.failure_count = 0
        self.circuit_open_until = 0.0
        self.state_cursor: Optional[str] = None  # holds 'since' timestamp, offset, or page id

    def _get_env_float(self, key: str, default: float) -> float:
        import os

        val = os.getenv(f"{self.platform.name}_{key}") or os.getenv(f"CONNECTOR_{key}")
        if val:
            try:
                return float(val)
            except ValueError:
                pass
        return default

    def _get_env_int(self, key: str, default: int) -> int:
        import os

        val = os.getenv(f"{self.platform.name}_{key}") or os.getenv(f"CONNECTOR_{key}")
        if val:
            try:
                return int(val)
            except ValueError:
                pass
        return default

    @abc.abstractmethod
    async def fetch_raw_data(self) -> List[Dict[str, Any]]:
        """
        Fetches raw content from the platform API since the last cursor/state.
        Must respect cursor/since pattern and raise exceptions on transient errors.
        """
        pass

    @abc.abstractmethod
    def normalize(self, raw_item: Dict[str, Any]) -> Dict[str, Any]:
        """
        Normalizes a platform-specific API item into the standard signal shape:
        {
            "text": str,
            "platform": PlatformType,
            "author": Optional[str],
            "author_followers": Optional[int],
            "url": Optional[str],
            "language": str (default "en"),
            "engagement": dict (likes, shares, comments, views),
            "metadata": dict,
            "created_at": datetime (UTC)
        }
        """
        pass

    def check_circuit(self) -> None:
        """Verifies if the circuit breaker is currently open."""
        now = time.time()
        if self.circuit_open_until > now:
            raise CircuitBreakerOpenException(
                f"Circuit breaker for platform {self.platform.value} is OPEN until {datetime.fromtimestamp(self.circuit_open_until, tz=timezone.utc).isoformat()}"
            )
        elif self.failure_count >= self.failure_threshold:
            # Half-open state reset
            logger.info(
                f"Circuit breaker for platform {self.platform.value} transitioning to HALF-OPEN/CLOSED"
            )
            self.failure_count = 0

    async def execute_cycle(self, deduplicator: Any, publisher: Any) -> Dict[str, Any]:
        """
        Executes a single polling cycle:
        1. Check circuit breaker.
        2. Fetch raw data with exponential backoff retry.
        3. Normalize signals.
        4. Hand off to deduplication + publishing.
        5. Record statistics and manage state cursors.
        """
        start_time = time.time()
        stats = {
            "platform": self.platform.value,
            "fetched": 0,
            "new": 0,
            "duplicates": 0,
            "duration_ms": 0.0,
            "status": "success",
            "error": None,
        }

        try:
            self.check_circuit()
        except CircuitBreakerOpenException as cbe:
            stats["status"] = "circuit_open"
            stats["error"] = str(cbe)
            return stats

        logger.info(f"Starting fetch cycle for platform: {self.platform.value}")

        # Fetch raw data with retry backoff
        raw_items = []
        retries = 3
        backoff = 1.0

        for attempt in range(retries):
            try:
                raw_items = await self.fetch_raw_data()
                self.failure_count = 0  # reset failures on success
                break
            except Exception as e:
                self.failure_count += 1
                logger.warning(
                    f"Fetch failure on {self.platform.value} (attempt {attempt + 1}/{retries}): {e}"
                )
                if self.failure_count >= self.failure_threshold:
                    self.circuit_open_until = time.time() + self.recovery_timeout
                    logger.error(
                        f"Circuit breaker OPENED for {self.platform.value} due to repeated failures."
                    )

                if attempt == retries - 1:
                    stats["status"] = "failed"
                    stats["error"] = str(e)
                    return stats

                await asyncio.sleep(backoff)
                backoff *= 2.0

        stats["fetched"] = len(raw_items)

        # Process and ingest items
        for raw_item in raw_items:
            try:
                normalized = self.normalize(raw_item)
                # Deduplication logic
                is_dup = await deduplicator.is_duplicate(normalized)
                if is_dup:
                    stats["duplicates"] += 1
                else:
                    stats["new"] += 1
                    # Publish normalized signal
                    await publisher.publish(normalized)
            except Exception as pe:
                logger.error(
                    f"Error normalizing/processing item for {self.platform.value}: {pe}",
                    exc_info=True,
                )

        duration = (time.time() - start_time) * 1000
        stats["duration_ms"] = duration

        logger.info(
            f"Finished fetch cycle for {self.platform.value}. "
            f"Fetched: {stats['fetched']}, New: {stats['new']}, "
            f"Duplicates: {stats['duplicates']}, Duration: {duration:.2f}ms"
        )
        return stats
