import os
import json
import logging
import asyncio
from abc import ABC, abstractmethod
from typing import Any
from aiokafka import AIOKafkaConsumer

logger = logging.getLogger("foresight.kafka_consumer")

class BaseConsumer(ABC):
    def __init__(self, topic: str) -> None:
        self.topic = topic
        self.bootstrap_servers = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
        self.enabled = os.getenv("KAFKA_ENABLED", "false").lower() in ("true", "1", "yes")
        self._consumer = None
        self._task = None
        self._running = False

    async def start(self) -> None:
        if not self.enabled:
            logger.info(f"Kafka consumer for topic {self.topic} is disabled.")
            return

        try:
            self._consumer = AIOKafkaConsumer(
                self.topic,
                bootstrap_servers=self.bootstrap_servers,
                group_id=f"foresight-{self.topic}-group",
                auto_offset_reset="earliest"
            )
            await self._consumer.start()
            self._running = True
            self._task = asyncio.create_task(self._run_loop())
            logger.info(f"Kafka consumer for topic {self.topic} started successfully.")
        except Exception as e:
            logger.warning(f"Failed to start Kafka consumer for {self.topic} (graceful degradation): {e}")
            self._consumer = None

    async def stop(self) -> None:
        self._running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None

        if self._consumer:
            try:
                await self._consumer.stop()
                logger.info(f"Kafka consumer for topic {self.topic} stopped.")
            except Exception as e:
                logger.warning(f"Error stopping Kafka consumer: {e}")
            finally:
                self._consumer = None

    async def _run_loop(self) -> None:
        while self._running:
            try:
                async for msg in self._consumer:
                    try:
                        payload = json.loads(msg.value.decode("utf-8"))
                        await self.process_message(payload)
                    except Exception as pe:
                        logger.error(f"Error processing message in consumer {self.topic}: {pe}")
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Error in consumer loop for {self.topic}: {e}")
                await asyncio.sleep(5)  # Backoff before retrying consumer loop

    @abstractmethod
    async def process_message(self, message: Any) -> None:
        pass


class SignalConsumer(BaseConsumer):
    def __init__(self) -> None:
        super().__init__("raw-signals")

    async def process_message(self, message: Any) -> None:
        logger.info(f"SignalConsumer received message: {message}")
        # Here we would invoke the processing pipeline.
        # For the scope of Agent 3, printing/logging is sufficient.
