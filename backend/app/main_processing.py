"""
Foresight Processing Service — FastAPI Entry Point
==================================================
Phase 4: Consumes raw signals from Kafka, runs NLP, embeddings, and HDBSCAN/PyOD clustering.
"""

import json
import logging
import os
from contextlib import asynccontextmanager
from datetime import datetime

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import ORJSONResponse

from app.cache.redis_cache import close_redis
from app.db.database import close_db, init_db
from app.services.kafka_consumer import SignalConsumer
from app.services.kafka_producer import kafka_producer


class JSONFormatter(logging.Formatter):
    def format(self, record):
        return json.dumps(
            {
                "timestamp": datetime.utcnow().isoformat() + "Z",
                "level": record.levelname,
                "logger": record.name,
                "message": record.getMessage(),
                "module": record.module,
            }
        )


def setup_logging():
    logger = logging.getLogger("foresight.processing")
    handler = logging.StreamHandler()
    handler.setFormatter(JSONFormatter())
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)
    return logger


logger = setup_logging()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Foresight Processing Service starting...")
    await init_db()
    await kafka_producer.start()

    # Warm up FAISS index
    try:
        from app.services.embeddings import faiss_index_service

        await faiss_index_service.warmup()
    except Exception as e:
        logger.error(f"Failed to run embeddings warmup: {e}")

    app.state.signal_consumer = SignalConsumer()
    try:
        await app.state.signal_consumer.start()
    except Exception as e:
        logger.error(f"Failed to start SignalConsumer: {e}")

    yield
    logger.info("Foresight Processing Service shutting down...")

    try:
        await app.state.signal_consumer.stop()
    except Exception as e:
        logger.error(f"Failed to stop SignalConsumer: {e}")

    await kafka_producer.stop()
    await close_redis()
    await close_db()


app = FastAPI(
    title="Foresight Processing Service",
    description="Processes raw signals and aggregates them into trends.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    default_response_class=ORJSONResponse,
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def log_requests(request, call_next):
    start = datetime.utcnow()
    response = await call_next(request)
    ms = (datetime.utcnow() - start).total_seconds() * 1000
    logger.info(f"{request.method} {request.url.path} -> {response.status_code} ({ms:.1f}ms)")
    return response


@app.get("/health", tags=["system"])
@app.get("/api/health", tags=["system"])
async def health():
    return {
        "status": "healthy",
        "service": "Processing Service",
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


@app.get("/", tags=["system"])
async def root():
    return {"service": "Foresight Processing Service", "version": "1.0.0", "docs": "/docs"}
