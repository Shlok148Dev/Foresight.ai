"""
Foresight API Gateway Service — FastAPI Entry Point
===================================================
Phase 4: Exposes public REST API and WebSocket interfaces.
Retains direct DB read access for fast lookups and writes through Kafka.
"""

import json
import logging
import os
from contextlib import asynccontextmanager
from datetime import datetime

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import ORJSONResponse

from app.api.auth import router as auth_router
from app.api.detections import router as detections_router
from app.api.monitoring import metrics_middleware
from app.api.monitoring import router as monitoring_router
from app.api.search import router as search_router
from app.api.signals import router as signals_router
from app.api.websocket import router as ws_router
from app.cache.redis_cache import close_redis
from app.db.database import close_db, init_db
from app.middleware.rate_limit import RateLimitMiddleware
from app.middleware.security import SecurityHeadersMiddleware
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
    logger = logging.getLogger("foresight.gateway")
    handler = logging.StreamHandler()
    handler.setFormatter(JSONFormatter())
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)
    return logger


logger = setup_logging()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Foresight API Gateway starting...")
    await init_db()
    await kafka_producer.start()

    yield
    logger.info("Foresight API Gateway shutting down...")
    await kafka_producer.stop()
    await close_redis()
    await close_db()


app = FastAPI(
    title="Foresight API Gateway",
    description="Public routing and WebSockets surface for Foresight AI.",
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

# Rate limiting
app.add_middleware(RateLimitMiddleware)

# Security headers
app.add_middleware(SecurityHeadersMiddleware)


@app.middleware("http")
async def log_requests(request, call_next):
    start = datetime.utcnow()
    response = await call_next(request)
    ms = (datetime.utcnow() - start).total_seconds() * 1000
    logger.info(f"{request.method} {request.url.path} -> {response.status_code} ({ms:.1f}ms)")
    return response


# Gateway Routes
app.include_router(auth_router, prefix="/api")
app.include_router(signals_router, prefix="/api")
app.include_router(detections_router, prefix="/api")
app.include_router(search_router, prefix="/api")
app.include_router(ws_router)
app.include_router(monitoring_router)
app.middleware("http")(metrics_middleware)


@app.get("/health", tags=["system"])
@app.get("/api/health", tags=["system"])
async def health():
    return {
        "status": "healthy",
        "service": "API Gateway",
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


@app.get("/", tags=["system"])
async def root():
    return {"service": "Foresight API Gateway", "version": "1.0.0", "docs": "/docs"}
