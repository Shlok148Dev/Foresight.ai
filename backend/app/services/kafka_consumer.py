import os
import json
import logging
import asyncio
import time
from abc import ABC, abstractmethod
from typing import Any, Dict
from aiokafka import AIOKafkaConsumer
from sqlalchemy.future import select
from uuid import UUID

from app.db.database import async_session_factory
from app.models.database import Signal, FailedSignal
from app.services.nlp_processor import nlp_processor
from app.services.embeddings import embedding_service, faiss_index_service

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
                auto_offset_reset="earliest",
                enable_auto_commit=False,  # Manual commits for backpressure & reliability
            )
            await self._consumer.start()
            self._running = True
            self._task = asyncio.create_task(self._run_loop())
            logger.info(f"Kafka consumer for topic {self.topic} started successfully.")
        except Exception as e:
            logger.warning(
                f"Failed to start Kafka consumer for {self.topic} (graceful degradation): {e}"
            )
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
                        # Acknowledge/commit after successful processing
                        await self._consumer.commit()
                    except Exception as pe:
                        logger.error(f"Error processing message in consumer {self.topic}: {pe}")
                        # Even if single processing fails, we commit the offset to prevent infinite loop of poison pill
                        await self._consumer.commit()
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
        self.processed_count = 0
        self.failed_count = 0
        self.total_time_ms = 0.0

    async def process_message(self, message: Any) -> None:
        start_time = time.time()
        logger.info(f"SignalConsumer: Processing message: {message}")

        # 1. Validation
        if not isinstance(message, dict):
            await self._handle_dlq(None, message, "Payload is not a valid JSON object.")
            return

        signal_id = message.get("signal_id")
        text = message.get("text")
        platform = message.get("platform")

        if not signal_id or not text or not platform:
            await self._handle_dlq(
                signal_id,
                message,
                f"Missing required fields. signal_id: {signal_id}, text: {text is not None}, platform: {platform}",
            )
            return

        # 2. Main processing pipeline
        try:
            async with async_session_factory() as session:
                # Retrieve existing signal from DB
                res = await session.execute(select(Signal).where(Signal.id == UUID(signal_id)))
                signal = res.scalar_one_or_none()

                if not signal:
                    await self._handle_dlq(
                        signal_id, message, f"Signal with ID {signal_id} not found in database."
                    )
                    return

                # NLP enrichment
                nlp_result = nlp_processor.process_signal(signal.text, signal.platform.value)
                if not nlp_result:
                    # nlp_processor returns None if md5 duplicate check triggers
                    logger.info(f"Signal {signal_id} skipped by NLP deduplicator.")
                    return

                # Generate Embeddings
                embedding = embedding_service.generate_embedding(signal.text)

                # Update database signal fields
                signal.sentiment = nlp_result.get("sentiment", "neutral")
                signal.category = nlp_result.get("category", "general")
                signal.entities = nlp_result.get("entities", [])
                signal.keywords = nlp_result.get("keywords", [])
                signal.embedding = embedding

                await session.commit()
                logger.info(f"Signal {signal_id} successfully processed and updated in database.")

                # 3. Add to FAISS Index
                signal_dict = {
                    "id": str(signal.id),
                    "text": signal.text,
                    "platform": (
                        signal.platform.value
                        if hasattr(signal.platform, "value")
                        else str(signal.platform)
                    ),
                    "author": signal.author,
                    "created_at": signal.created_at.isoformat() if signal.created_at else None,
                }
                faiss_index_service.add_signal(signal_dict, embedding)

                # Tracking metrics
                self.processed_count += 1
                duration = (time.time() - start_time) * 1000
                self.total_time_ms += duration
                logger.info(
                    f"SignalConsumer Stats: Success count: {self.processed_count}, "
                    f"Average processing time: {self.total_time_ms / self.processed_count:.2f}ms"
                )

        except Exception as e:
            logger.error(f"Pipeline error for signal {signal_id}: {e}", exc_info=True)
            self.failed_count += 1
            await self._handle_dlq(signal_id, message, str(e))

    async def _handle_dlq(self, signal_id: Any, raw_msg: Any, error_msg: str) -> None:
        """Route failed/malformed signals to the FailedSignal DLQ table."""
        logger.warning(f"DLQ: Routing signal {signal_id} to DLQ table. Error: {error_msg}")
        try:
            async with async_session_factory() as session:
                failed = FailedSignal(
                    signal_id=str(signal_id) if signal_id else None,
                    raw_message=raw_msg,
                    error_message=error_msg,
                )
                session.add(failed)
                await session.commit()
        except Exception as de:
            logger.error(f"DLQ: Critical failure writing to failed_signals table: {de}")


class TrendConsumer(BaseConsumer):
    """
    Kafka consumer for detected-trends topic.
    Broadcasts trend updates over WebSocket connection manager.
    """

    def __init__(self) -> None:
        super().__init__("detected-trends")

    async def process_message(self, message: Any) -> None:
        logger.info(f"TrendConsumer: Received trend update: {message}")
        try:
            from app.api.websocket import manager

            # Broadcast trend_update event to websocket clients
            await manager.broadcast({"type": "trend_update", "data": message})
        except Exception as e:
            logger.error(f"TrendConsumer: Failed to broadcast trend update: {e}")


class ForecastConsumer(BaseConsumer):
    """
    Kafka consumer for trend-forecasts topic.
    Broadcasts forecast updates over WebSocket connection manager.
    """

    def __init__(self) -> None:
        super().__init__("trend-forecasts")

    async def process_message(self, message: Any) -> None:
        logger.info(f"ForecastConsumer: Received forecast update: {message}")
        try:
            from app.api.websocket import manager

            # Broadcast forecast_update event to websocket clients
            await manager.broadcast({"type": "forecast_update", "data": message})
        except Exception as e:
            logger.error(f"ForecastConsumer: Failed to broadcast forecast update: {e}")
