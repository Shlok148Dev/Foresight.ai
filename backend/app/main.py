"""
Foresight Backend — FastAPI Application Entry Point
=====================================================
Week 4: Added security headers middleware, WebSocket hub, version 0.3.0.
"""

import os
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), "../../.env"))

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
    logger = logging.getLogger("foresight")
    handler = logging.StreamHandler()
    handler.setFormatter(JSONFormatter())
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)
    return logger


logger = setup_logging()


# Distributed Mode configuration helper
DISTRIBUTED_MODE = os.getenv("DISTRIBUTED_MODE", "false").lower() in ("true", "1", "yes")

if DISTRIBUTED_MODE:
    RUN_SIGNAL_CONSUMER = os.getenv("RUN_SIGNAL_CONSUMER", "false").lower() in ("true", "1", "yes")
    RUN_TREND_CONSUMER = os.getenv("RUN_TREND_CONSUMER", "false").lower() in ("true", "1", "yes")
    RUN_FORECAST_CONSUMER = os.getenv("RUN_FORECAST_CONSUMER", "false").lower() in (
        "true",
        "1",
        "yes",
    )
    RUN_INGESTION = os.getenv("RUN_INGESTION", "false").lower() in ("true", "1", "yes")
else:
    # Monolith mode runs all components by default
    RUN_SIGNAL_CONSUMER = True
    RUN_TREND_CONSUMER = True
    RUN_FORECAST_CONSUMER = True
    RUN_INGESTION = True


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Foresight backend starting...")
    await init_db()
    await kafka_producer.start()

    # Warm up FAISS index in background to prevent blocking server launch
    try:
        from app.services.embeddings import faiss_index_service
        import asyncio
        asyncio.create_task(faiss_index_service.warmup())
    except Exception as e:
        logger.error(f"Failed to run embeddings warmup background task: {e}")

    # Wire and start ingestion and consumer services
    from app.services.connectors.orchestrator import ingestion_orchestrator
    from app.services.kafka_consumer import ForecastConsumer, SignalConsumer, TrendConsumer

    app.state.signal_consumer = SignalConsumer()
    app.state.trend_consumer = TrendConsumer()
    app.state.forecast_consumer = ForecastConsumer()

    if RUN_INGESTION:
        try:
            await ingestion_orchestrator.start()
        except Exception as e:
            logger.error(f"Failed to start ingestion orchestrator: {e}")

    if RUN_SIGNAL_CONSUMER:
        try:
            await app.state.signal_consumer.start()
        except Exception as e:
            logger.error(f"Failed to start SignalConsumer: {e}")

    if RUN_TREND_CONSUMER:
        try:
            await app.state.trend_consumer.start()
        except Exception as e:
            logger.error(f"Failed to start TrendConsumer: {e}")

    if RUN_FORECAST_CONSUMER:
        try:
            await app.state.forecast_consumer.start()
        except Exception as e:
            logger.error(f"Failed to start ForecastConsumer: {e}")

    yield
    logger.info("Foresight backend shutting down...")

    # Stop ingestion and consumer services
    if RUN_INGESTION:
        try:
            await ingestion_orchestrator.stop()
        except Exception as e:
            logger.error(f"Failed to stop ingestion orchestrator: {e}")

    if RUN_FORECAST_CONSUMER:
        try:
            await app.state.forecast_consumer.stop()
        except Exception as e:
            logger.error(f"Failed to stop ForecastConsumer: {e}")

    if RUN_TREND_CONSUMER:
        try:
            await app.state.trend_consumer.stop()
        except Exception as e:
            logger.error(f"Failed to stop TrendConsumer: {e}")

    if RUN_SIGNAL_CONSUMER:
        try:
            await app.state.signal_consumer.stop()
        except Exception as e:
            logger.error(f"Failed to stop SignalConsumer: {e}")

    await kafka_producer.stop()
    await close_redis()
    await close_db()


app = FastAPI(
    title="Foresight API",
    description="AI-powered trend intelligence — detect emerging trends before they go mainstream.",
    version="0.3.0",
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

# Rate limiting (Redis-backed with in-memory fallback)
app.add_middleware(RateLimitMiddleware)

# Security headers (OWASP best practices)
app.add_middleware(SecurityHeadersMiddleware)


@app.middleware("http")
async def log_requests(request, call_next):
    start = datetime.utcnow()
    response = await call_next(request)
    ms = (datetime.utcnow() - start).total_seconds() * 1000
    logger.info(f"{request.method} {request.url.path} -> {response.status_code} ({ms:.1f}ms)")
    return response


# ── Routes ──
app.include_router(auth_router, prefix="/api")
app.include_router(signals_router, prefix="/api")
app.include_router(detections_router, prefix="/api")
app.include_router(search_router, prefix="/api")
app.include_router(ws_router)  # WebSocket: /ws/signals, /ws/trends
app.include_router(monitoring_router)
app.middleware("http")(metrics_middleware)


@app.get("/health", tags=["system"])
@app.get("/api/health", tags=["system"])
async def health():
    return {
        "status": "healthy",
        "version": "0.3.0",
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

# Serve Next.js frontend static assets if built
frontend_out = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../frontend/out"))
if os.path.exists(frontend_out) and os.environ.get("TESTING") != "true":
    app.mount("/_next", StaticFiles(directory=os.path.join(frontend_out, "_next")), name="next-assets")
    
    @app.get("/")
    async def root():
        return FileResponse(os.path.join(frontend_out, "index.html"))
        
    @app.get("/dashboard")
    async def serve_dashboard():
        return FileResponse(os.path.join(frontend_out, "dashboard.html"))
        
    @app.get("/feed")
    async def serve_feed():
        return FileResponse(os.path.join(frontend_out, "feed.html"))
        
    @app.get("/login")
    async def serve_login():
        return FileResponse(os.path.join(frontend_out, "login.html"))
        
    @app.get("/signup")
    async def serve_signup():
        return FileResponse(os.path.join(frontend_out, "signup.html"))
        
    @app.get("/search")
    async def serve_search():
        return FileResponse(os.path.join(frontend_out, "search.html"))
else:
    @app.get("/", tags=["system"])
    async def root():
        return {"service": "Foresight API", "version": "0.3.0", "docs": "/docs"}
