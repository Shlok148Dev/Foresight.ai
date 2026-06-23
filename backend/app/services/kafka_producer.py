import os
import json
import logging
from typing import Any
from aiokafka import AIOKafkaProducer
from aiokafka.errors import KafkaError

logger = logging.getLogger("foresight.kafka_producer")


class KafkaProducerService:
    def __init__(self) -> None:
        self.bootstrap_servers = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
        self.enabled = os.getenv("KAFKA_ENABLED", "false").lower() in ("true", "1", "yes")
        self._producer = None

    async def start(self) -> None:
        if not self.enabled:
            logger.info("Kafka producer is disabled.")
            return

        try:
            self._producer = AIOKafkaProducer(
                bootstrap_servers=self.bootstrap_servers,
                value_serializer=lambda v: json.dumps(v, default=str).encode("utf-8"),
            )
            await self._producer.start()
            logger.info("Kafka producer started successfully.")
        except Exception as e:
            logger.warning(f"Failed to start Kafka producer (graceful degradation): {e}")
            self._producer = None

    async def stop(self) -> None:
        if self._producer:
            try:
                await self._producer.stop()
                logger.info("Kafka producer stopped.")
            except Exception as e:
                logger.warning(f"Error stopping Kafka producer: {e}")
            finally:
                self._producer = None

    async def publish(self, topic: str, message: Any) -> None:
        if not self.enabled or not self._producer:
            logger.debug(f"Kafka not enabled or unavailable, skipping publish to topic {topic}.")
            return

        try:
            await self._producer.send_and_wait(topic, message)
            logger.debug(f"Published message to {topic}")
        except Exception as e:
            logger.warning(f"Failed to publish message to Kafka topic {topic}: {e}")


# Singleton instance
kafka_producer = KafkaProducerService()
