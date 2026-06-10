# Foresight AI — Existing Codebase Inventory
Generated: 2026-06-10

## Summary
| Metric | Value |
|--------|-------|
| Total files | 123 |
| COMPLETE | 119 |
| PARTIAL | 1 |
| STUB | 3 |
| BROKEN | 0 |
| EMPTY | 0 |
| Overall completion | 96.75% |

## Files Requiring Immediate Attention
* **[embeddings.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/services/embeddings.py)** (PARTIAL) — `find_similar_signals` is a placeholder returning `[]`. Needs pgvector SQLAlchemy implementation.
* **[docs/README.md](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/docs/README.md)** (STUB) — Contains only 2 lines explaining that the folder holds documentation. Needs expansion to catalog individual manuals.
* **[shared/README.md](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/shared/README.md)** (STUB) — Contains only 3 lines detailing that shared code resides here. Lacks any package definition or links.
* **[tests/README.md](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/tests/README.md)** (STUB) — Contains a single line describing that test suites run from this folder. Lacks execution instructions.

## Full Inventory by Directory

### /backend
| File | Lines | Purpose | Status | Notes |
| :--- | :---: | :--- | :--- | :--- |
| [backend/Dockerfile](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/Dockerfile) | 28 | Docker container settings for the FastAPI backend service. | **COMPLETE** | Container config |
| [backend/pyproject.toml](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/pyproject.toml) | 32 | Formatter/linter config for Black, Ruff, and MyPy. | **COMPLETE** | TOML config |
| [backend/requirements.txt](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/requirements.txt) | 91 | Backend package dependencies including FastAPI, SQLAlchemy, and Celery. | **COMPLETE** | Requirements config |
| [backend/test.db](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/test.db) | 0 | Local SQLite test database. | **COMPLETE** | SQLite DB file |
| [backend/db/init.sql](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/db/init.sql) | 22 | PostgreSQL database schema initialization. | **COMPLETE** | SQL schema |
| [backend/db/supabase_migration.sql](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/db/supabase_migration.sql) | 227 | Database schema, RLS policies, and triggers on Supabase. | **COMPLETE** | SQL migration |
| [backend/app/\_\_init\_\_.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/__init__.py) | 1 | Python package initializer. | **COMPLETE** | Initialization |
| [backend/app/main.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/main.py) | 107 | Root FastAPI app config with routes and CORS middleware. | **COMPLETE** | API entry point |
| [backend/app/api/\_\_init\_\_.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/api/__init__.py) | 1 | API module package initializer. | **COMPLETE** | Initialization |
| [backend/app/api/auth.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/api/auth.py) | 50 | Endpoints for authentication (login, register, refresh, profile). | **COMPLETE** | API route |
| [backend/app/api/detections.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/api/detections.py) | 227 | Endpoints for active trends and signal detections management. | **COMPLETE** | API route |
| [backend/app/api/monitoring.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/api/monitoring.py) | 114 | Monitoring endpoint returning Prometheus telemetry. | **COMPLETE** | API route |
| [backend/app/api/search.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/api/search.py) | 72 | ElasticSearch interface endpoints for text and query indexing. | **COMPLETE** | API route |
| [backend/app/api/signals.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/api/signals.py) | 311 | Endpoints for ingesting, validating, and publishing signals. | **COMPLETE** | API route |
| [backend/app/api/websocket.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/api/websocket.py) | 98 | Real-time WebSocket connection router for push notifications. | **COMPLETE** | API route |
| [backend/app/cache/\_\_init\_\_.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.app/cache/__init__.py) | 1 | Cache module package initializer. | **COMPLETE** | Initialization |
| [backend/app/cache/redis_cache.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/cache/redis_cache.py) | 224 | Redis cache wrapper for reading, writing, and key expiry. | **COMPLETE** | Cache service |
| [backend/app/db/\_\_init\_\_.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/db/__init__.py) | 1 | Database module package initializer. | **COMPLETE** | Initialization |
| [backend/app/db/database.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/db/database.py) | 154 | Async SQLAlchemy database engine setup and session mapping. | **COMPLETE** | DB settings |
| [backend/app/middleware/\_\_init\_\_.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/middleware/__init__.py) | 1 | Middleware package initializer. | **COMPLETE** | Initialization |
| [backend/app/middleware/rate_limit.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/middleware/rate_limit.py) | 177 | Redis-backed sliding-window API rate limit middleware. | **COMPLETE** | Middleware |
| [backend/app/middleware/security.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/middleware/security.py) | 65 | Sets headers for CORS and other web client security features. | **COMPLETE** | Middleware |
| [backend/app/models/\_\_init\_\_.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/models/__init__.py) | 1 | Database models package initializer. | **COMPLETE** | Initialization |
| [backend/app/models/database.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/models/database.py) | 285 | SQLAlchemy database models representing PostgreSQL tables. | **COMPLETE** | DB models |
| [backend/app/monitoring/jaeger_tracing.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/monitoring/jaeger_tracing.py) | 29 | OpenTelemetry/Jaeger application request tracing configuration. | **COMPLETE** | Tracing service |
| [backend/app/monitoring/prometheus_metrics.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/monitoring/prometheus_metrics.py) | 26 | Exposes Prometheus counters and histograms. | **COMPLETE** | Metrics service |
| [backend/app/services/\_\_init\_\_.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/services/__init__.py) | 1 | Services module package initializer. | **COMPLETE** | Initialization |
| [backend/app/services/auth.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/services/auth.py) | 300 | Backend service implementing user authentication and session tokens. | **COMPLETE** | Auth service |
| [backend/app/services/detection.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/services/detection.py) | 491 | Implements active trend analysis and anomaly detection. | **COMPLETE** | Detection service |
| [backend/app/services/embeddings.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/services/embeddings.py) | 43 | Semantic embeddings using sentence-transformers. | **PARTIAL** | Placeholder logic |
| [backend/app/services/llm_orchestration.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/services/llm_orchestration.py) | 84 | Interfacing with the Groq API using LangChain workflows. | **COMPLETE** | LLM orchestrator |
| [backend/app/services/mirofish_integration.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/services/mirofish_integration.py) | 116 | Implements MiroFish community modeling and adoption virality. | **COMPLETE** | Integration service |
| [backend/app/services/nlp_processor.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/services/nlp_processor.py) | 140 | Text sentiment extraction and NLP scoring. | **COMPLETE** | NLP service |
| [backend/app/services/search.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/services/search.py) | 77 | Handles document retrieval and indexing with ElasticSearch. | **COMPLETE** | Search service |
| [backend/app/utils/\_\_init\_\_.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/utils/__init__.py) | 1 | Package initializer for utilities. | **COMPLETE** | Utilities |
| [backend/tests/\_\_init\_\_.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/__init__.py) | 1 | Package initializer for testing suite. | **COMPLETE** | Testing |
| [backend/tests/conftest.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/conftest.py) | 83 | Pytest global configuration fixtures and mocks. | **COMPLETE** | Testing |
| [backend/tests/test_auth.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/test_auth.py) | 121 | Unit tests checking registration and JWT handling. | **COMPLETE** | Testing |
| [backend/tests/test_cache.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/test_cache.py) | 97 | Unit tests checking Redis read/write cache rules. | **COMPLETE** | Testing |
| [backend/tests/test_detection.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/test_detection.py) | 197 | Unit tests verifying anomaly detections and algorithms. | **COMPLETE** | Testing |
| [backend/tests/test_detections.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/test_detections.py) | 68 | Integration tests checking api routes for detections. | **COMPLETE** | Testing |
| [backend/tests/test_health.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/test_health.py) | 30 | Verifies application health check status endpoints. | **COMPLETE** | Testing |
| [backend/tests/test_monitoring.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/test_monitoring.py) | 23 | Assures Prometheus metrics are successfully gathered. | **COMPLETE** | Testing |
| [backend/tests/test_nlp_processor.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/test_nlp_processor.py) | 46 | Validates keyword extraction and text analysis. | **COMPLETE** | Testing |
| [backend/tests/test_performance_security.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/test_performance_security.py) | 163 | Focuses on checking rate limits and stress benchmarks. | **COMPLETE** | Testing |
| [backend/tests/test_rate_limit.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/test_rate_limit.py) | 46 | Confirms sliding window restrictions function. | **COMPLETE** | Testing |
| [backend/tests/test_signals.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/test_signals.py) | 131 | Checks signal verification and ingestion routes. | **COMPLETE** | Testing |
| [backend/tests/test_supabase.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/test_supabase.py) | 99 | Verifies synchronization flow and DB triggers. | **COMPLETE** | Testing |
| [backend/tests/integration/\_\_init\_\_.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/integration/__init__.py) | 1 | Initializer for backend integration tests package. | **COMPLETE** | Testing |
| [backend/tests/integration/test_api_integration.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/tests/integration/test_api_integration.py) | 208 | End-to-end integration suite for client API flows. | **COMPLETE** | Testing |

### /frontend
| File | Lines | Purpose | Status | Notes |
| :--- | :---: | :--- | :--- | :--- |
| [frontend/.env.local.example](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/.env.local.example) | 15 | Template variables config for localhost frontend. | **COMPLETE** | Config template |
| [frontend/Dockerfile](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/Dockerfile) | 43 | Multistage Docker configuration for building Next.js. | **COMPLETE** | Container config |
| [frontend/lighthouserc.js](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/lighthouserc.js) | 23 | Audit guidelines rule schema config for Lighthouse CLI. | **COMPLETE** | JS config |
| [frontend/next-env.d.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/next-env.d.ts) | 6 | Types declaration file for Next.js. | **COMPLETE** | TS declarations |
| [frontend/next.config.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/next.config.ts) | 16 | Configuration parameters for Next.js app compilation. | **COMPLETE** | TS config |
| [frontend/package.json](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/package.json) | 74 | Frontend dependency manifest and build runner configurations. | **COMPLETE** | Dependencies |
| [frontend/package-lock.json](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/package-lock.json) | 14602 | Automatically managed lock file containing dependency tree details. | **COMPLETE** | Lockfile |
| [frontend/playwright.config.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/playwright.config.ts) | 33 | Setup file routing guidelines for Playwright E2E tests. | **COMPLETE** | TS config |
| [frontend/postcss.config.mjs](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/postcss.config.mjs) | 7 | Config file importing PostCSS and Tailwind. | **COMPLETE** | PostCSS config |
| [frontend/tsconfig.json](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/tsconfig.json) | 24 | TypeScript compiler options and workspace aliases rules. | **COMPLETE** | TS config |
| [frontend/vitest.config.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/vitest.config.ts) | 25 | Vitest test workspace and DOM configuration. | **COMPLETE** | TS config |
| [frontend/src/app/globals.css](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/app/globals.css) | 154 | Main global styling directives and color schemas. | **COMPLETE** | CSS global styles |
| [frontend/src/app/layout.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/app/layout.tsx) | 53 | Application base wrapper containing HTML body and page header. | **COMPLETE** | Root layout |
| [frontend/src/app/page.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/app/page.tsx) | 127 | Landing Page visual layout displaying product features. | **COMPLETE** | Landing page component |
| [frontend/src/app/providers.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/app/providers.tsx) | 24 | High-level theme and query providers. | **COMPLETE** | Providers component |
| [frontend/src/app/dashboard/page.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/app/dashboard/page.tsx) | 196 | Dashboard overview interface loading metric data. | **COMPLETE** | Dashboard page |
| [frontend/src/app/feed/page.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/app/feed/page.tsx) | 395 | Real-time signals feed and monitoring workspace view. | **COMPLETE** | Feed page |
| [frontend/src/app/login/page.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/app/login/page.tsx) | 127 | User login page structure with visual fields. | **COMPLETE** | Login page |
| [frontend/src/app/search/page.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/app/search/page.tsx) | 273 | Search querying interface with result listings. | **COMPLETE** | Search page |
| [frontend/src/app/signup/page.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/app/signup/page.tsx) | 205 | User signup layout panel. | **COMPLETE** | Signup page |
| [frontend/src/components/Badge.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/components/Badge.tsx) | 56 | Renders status tags and badges. | **COMPLETE** | Component |
| [frontend/src/components/Button.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/components/Button.tsx) | 83 | Standard interactive button wrapper with style variants. | **COMPLETE** | Component |
| [frontend/src/components/Card.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/components/Card.tsx) | 78 | UI layout card mapping. | **COMPLETE** | Component |
| [frontend/src/components/index.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/components/index.ts) | 7 | Component module export aggregator. | **COMPLETE** | Component index |
| [frontend/src/components/Input.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/components/Input.tsx) | 59 | Reusable input styling component. | **COMPLETE** | Component |
| [frontend/src/components/Modal.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/components/Modal.tsx) | 106 | Context popup dialog component wrapper. | **COMPLETE** | Component |
| [frontend/src/components/Sidebar.tsx](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/components/Sidebar.tsx) | 98 | Main dashboard sidebar control and routes sidebar. | **COMPLETE** | Component |
| [frontend/src/hooks/useAuth.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/hooks/useAuth.ts) | 85 | Connects user interactions with Zustand auth actions. | **COMPLETE** | React custom hook |
| [frontend/src/hooks/useSignals.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/hooks/useSignals.ts) | 96 | Exposes React hooks queries mapping signal structures. | **COMPLETE** | React custom hook |
| [frontend/src/hooks/useWebSocket.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/hooks/useWebSocket.ts) | 81 | React hook mapping active WebSocket events. | **COMPLETE** | React custom hook |
| [frontend/src/lib/animations.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/lib/animations.ts) | 76 | Custom visuals variants configuration using framer-motion. | **COMPLETE** | Framer motion configuration |
| [frontend/src/lib/api.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/lib/api.ts) | 91 | Base Axios setup handling client tokens automatically. | **COMPLETE** | Axios client config |
| [frontend/src/lib/utils.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/lib/utils.ts) | 10 | Shared utility functions (class name merger). | **COMPLETE** | Helper function |
| [frontend/src/lib/utils.test.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/lib/utils.test.ts) | 24 | Verifies frontend utility helper functions. | **COMPLETE** | Vitest unit testing |
| [frontend/src/store/auth.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/store/auth.ts) | 72 | Global Zustand store holding session authentication state. | **COMPLETE** | Zustand store |
| [frontend/src/store/auth.test.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/store/auth.test.ts) | 50 | Unit test verifying authentication store states. | **COMPLETE** | Vitest unit testing |
| [frontend/src/test/setup.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/src/test/setup.ts) | 2 | Vitest setup introducing web elements and DOM mockups. | **COMPLETE** | Testing setup |
| [frontend/tests/e2e/user-journey.spec.ts](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/frontend/tests/e2e/user-journey.spec.ts) | 128 | Automated Playwright validation check simulating user steps. | **COMPLETE** | Playwright E2E |

### /infra
| File | Lines | Purpose | Status | Notes |
| :--- | :---: | :--- | :--- | :--- |
| [k8s/monitoring-stack.yaml](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/k8s/monitoring-stack.yaml) | 92 | Kubernetes setups for Prometheus, Grafana, and Jaeger integrations. | **COMPLETE** | K8s manifest |
| [k8s/multi-region-setup.sh](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/k8s/multi-region-setup.sh) | 21 | Bash scripting automating multi-region GKE cluster setups. | **COMPLETE** | Setup script |

### / (root)
| File | Lines | Purpose | Status | Notes |
| :--- | :---: | :--- | :--- | :--- |
| [.coderabbit.yaml](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/.coderabbit.yaml) | 101 | Review guidelines and requirements configured for CodeRabbit. | **COMPLETE** | CodeRabbit config |
| [.env.example](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/.env.example) | 70 | Blueprint referencing env vars for local setup. | **COMPLETE** | Blueprint environment |
| [.gitignore](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/.gitignore) | 51 | Directs Git rules to ignore files like environment nodes. | **COMPLETE** | Git config |
| [docker-compose.yml](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/docker-compose.yml) | 87 | Builds and configures local Redis and Elasticsearch services. | **COMPLETE** | Service composition |
| [LICENSE](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/LICENSE) | 21 | MIT usage license details. | **COMPLETE** | License file |
| [metrics.json](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/metrics.json) | 120 | Tracker file logging backend and frontend metrics. | **COMPLETE** | Development metric store |
| [PROGRESS.md](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/PROGRESS.md) | 128 | Weekly development roadmap tracker and completed checklists. | **COMPLETE** | Roadmap tracker |
| [README.md](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/README.md) | 158 | Introduction setup guidelines and project information map. | **COMPLETE** | General documentation |
| [.github/workflows/ci.yml](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/.github/workflows/ci.yml) | 242 | Configures GitHub Actions CI checks for testing. | **COMPLETE** | CI workflows |
| [.github/workflows/lighthouse.yml](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/.github/workflows/lighthouse.yml) | 42 | Runs automated performance audits on frontend commits. | **COMPLETE** | CI workflows |
| [docs/DEPLOYMENT.md](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/docs/DEPLOYMENT.md) | 151 | Deployment configurations setup workflows documentation. | **COMPLETE** | Deployment documentation |
| [docs/README.md](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/docs/README.md) | 2 | Workspace documentation directory overview index. | **STUB** | Stub documentation |
| [docs/SUPABASE_SETUP.md](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/docs/SUPABASE_SETUP.md) | 178 | Guidance mapping SQLAlchemy structures to cloud-hosted Supabase. | **COMPLETE** | Database setup guide |
| [shared/README.md](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/shared/README.md) | 3 | Basic shared utilities directory documentation placeholder. | **STUB** | Stub documentation |
| [tests/README.md](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/tests/README.md) | 1 | Global test suites runner guidelines overview. | **STUB** | Stub documentation |
