"""
Foresight Ingestion Service — FastAPI Entry Point
=================================================
Phase 4: Manages scheduling of platform connectors (Reddit, Twitter, etc.),
deduplicates incoming signals, and publishes them to the Kafka raw-signals topic.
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
from app.services.connectors.orchestrator import ingestion_orchestrator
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
    logger = logging.getLogger("foresight.ingestion")
    handler = logging.StreamHandler()
    handler.setFormatter(JSONFormatter())
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)
    return logger


logger = setup_logging()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Foresight Ingestion Service starting...")
    # The ingestion service only needs Kafka and connectors orchestrator
    await kafka_producer.start()

    try:
        await ingestion_orchestrator.start()
    except Exception as e:
        logger.error(f"Failed to start ingestion orchestrator: {e}")

    yield
    logger.info("Foresight Ingestion Service shutting down...")

    try:
        await ingestion_orchestrator.stop()
    except Exception as e:
        logger.error(f"Failed to stop ingestion orchestrator: {e}")

    await kafka_producer.stop()
    await close_redis()


app = FastAPI(
    title="Foresight Ingestion Service",
    description="Manages data connectors and ingests social signals to Kafka.",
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
        "service": "Ingestion Service",
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


@app.get("/", tags=["system"])
async def root():
    return {"service": "Foresight Ingestion Service", "version": "1.0.0", "docs": "/docs"}
