# Foresight.ai System Architecture (Phase 1 Baseline)

This document maps out the system architecture, directory structures, database schema, Kafka topology, and API routes of the Foresight.ai platform after the completion of Phase 1.

---

## 1. Directory Structure

### Backend Layout
```
backend/
├── alembic/                 # Database migration scripts
├── app/
│   ├── api/                 # API controllers / routers (auth, signals, detections, websocket, search, monitoring)
│   ├── cache/               # Redis connection and cache configuration
│   ├── crud/                # Database access logic (CRUD operations)
│   ├── db/                  # DB configuration and base class
│   ├── middleware/          # FastAPI middleware (rate limiting, security headers, metrics)
│   ├── models/              # SQLAlchemy Database Models (database.py)
│   ├── monitoring/          # Prometheus metrics exporter
│   ├── schemas/             # Pydantic schemas for request/response validation
│   ├── services/            # Core business logic (NLP, FAISS, embeddings, Kafka, LLM, MiroFish)
│   ├── utils/               # Utilities (security, logging, etc.)
│   └── main.py              # Application entrypoint
├── tests/                   # Pytest suite
├── Dockerfile               # Backend Docker configuration
├── docker-compose.yml       # Docker environment setup
├── requirements.txt         # Python dependencies
└── pyproject.toml           # Pytest/Linter configurations
```

### Frontend Layout
```
frontend/
├── src/
│   ├── app/                 # Next.js App Router (dashboard, auth, globe landing)
│   ├── components/
│   │   ├── 3d/              # Three.js / React Three Fiber Globe and WebGL components
│   │   ├── dashboard/       # Layout, Sparklines, Stat Cards
│   │   ├── motion/          # Framer Motion transitions
│   │   ├── nav/             # Site Navbar
│   │   └── trends/          # Trend Cards & Detail Sheets
│   ├── hooks/               # Custom hooks (e.g. useRealtimeTrends)
│   ├── lib/                 # Core helper scripts / API clients
│   ├── store/               # Zustand state stores (trends.ts)
│   └── test/                # Test suites
├── Dockerfile               # Frontend Docker configuration
├── tailwind.config.ts       # Tailwind CSS design system utilities
└── package.json             # NPM dependencies
```

---

## 2. Database Schema (SQLAlchemy ORM)

The relational schema is configured in `backend/app/models/database.py` and maps to a PostgreSQL database:

*   **`users`**: Manages accounts, JWT authentication, preferences, and roles (`FREE`, `PRO`, `TEAM`, `ENTERPRISE`, `ADMIN`).
*   **`signals`**: Raw and normalized inputs ingested from sources.
    *   Fields: `id`, `text`, `platform` (Enum), `author`, `author_followers`, `url`, `language`, `engagement` (JSON), `metadata` (JSON), `created_at`, `ingested_at`, `trend_id`.
*   **`trends`**: Formed by DBSCAN clustering semantic signal groups.
    *   Fields: `id`, `topic`, `description`, `stage` (`SpreadStage` Enum), `confidence`, `signal_count`, `velocity`, `platforms` (JSON), `communities` (JSON), `keywords` (JSON), `action_prompt`, `metadata` (JSON), `first_seen`, `last_updated`.
*   **`forecasts`**: Predicts target spread velocity and engagement volumes.
    *   Fields: `id`, `trend_id`, `forecast_date`, `predicted_mentions`, `predicted_stage`, `predicted_velocity`, `confidence_lower`, `confidence_upper`, `model_version`, `created_at`.
*   **`propagations`**: Simulates virality pathways using MiroFish Monte Carlo models.
*   **`saved_signals`**: User-specific saved trends and custom alerts.
*   **`anomalies`**: Tracked trend spikes or unusual behaviors.

---

## 3. Kafka Topology

*   **`raw-signals`**: Used for publishing normalized signals from connectors. Consumed by `SignalConsumer` in the backend to trigger NLP annotation, vector embedding generation, and insert records into database/FAISS.
*   **`detected-trends`**: Used for broadcasting clustered/merged trends.
*   **`trend-forecasts`**: Used for broadcasting new time-series projections.

---

## 4. REST & WebSocket Route Registry

### REST Endpoints
*   `POST /api/auth/register` - Create user profile
*   `POST /api/auth/token` - Authenticate & obtain JWT
*   `GET /api/signals` - List ingested signals (paginated)
*   `POST /api/signals` - Manually publish a signal
*   `GET /api/detections` - List active detected trends (paginated)
*   `GET /api/detections/{id}` - Retrieve detail metrics for a trend
*   `GET /api/search` - Hybrid vector and keyword search over signals
*   `GET /health` / `/api/health` - System health check
*   `GET /metrics` - Prometheus metrics dashboard

### WebSocket Endpoints
*   `/ws/signals` - Live raw signals streaming
*   `/ws/trends` - Live detected trends and update alerts
*   `/ws/stats` - Dashboard periodic metrics statistics
