# Foresight AI — Rebuild Plan
Generated: 2026-06-10

Every gap from GAP_ANALYSIS.md and P1 tech debt item is addressed here.

## Tech Debt — P1 (must fix before Phase 1 starts)
| ID | Issue | File | Fix |
|----|-------|------|-----|
| TD-001 | Hardcoded Supabase default `DATABASE_URL` | [database.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/db/database.py#L31-L34) | Remove hardcoded fallback; raise a `RuntimeError` if environment variable is not defined. |
| TD-002 | Missing Next.js Error Boundaries | `frontend/src/app` | Create root-level `error.tsx` and `global-error.tsx` pages. |
| TD-003 | Missing Alembic Configuration | `backend/` | Run `alembic init` to initialize the migrations directory; migrate existing SQL initialization schemas. |

---

## Phase 1 — Backend Foundation (Weeks 1–3)
| ID | Task | Squad | Size | Depends on |
|----|------|-------|------|------------|
| P1-001 | Align REST route names (`/api/v1/detections` → `/api/trends`, etc.) | Backend | S | TD-001 |
| P1-002 | Configure REST API Auth namespace and add `/api/auth/logout` | Backend | S | P1-001 |
| P1-003 | Implement database models and tables for `anomalies` | Backend | S | TD-003 |
| P1-004 | Map database entity names (`detections` → `trends`, `simulations` → `propagations`) | Backend | M | P1-003 |
| P1-005 | Implement vector similarity search with `pgvector` in `embeddings.py` | ML | M | P1-004 |
| P1-006 | Integrate FAISS CPU/GPU index cache for similarity search | ML | M | P1-005 |
| P1-007 | Implement Kafka Producer for `raw-signals` topic | Infra | M | P1-002 |
| P1-008 | Implement Kafka Consumers for core ingestion and processing | Infra | L | P1-007 |

---

## Phase 2 — First AI Pipeline (Weeks 4–5)
| ID | Task | Squad | Size | Depends on |
|----|------|-------|------|------------|
| P2-001 | Integrate Redis Bloom Filter for signal deduplication | Backend | M | P1-008 |
| P2-002 | Build Signal Ingestion Engine (50+ scraping connectors) | Backend | L | P2-001 |
| P2-003 | Update NLP Processor with advanced spaCy classifications | ML | M | P1-002 |

---

## Phase 3 — Advanced ML (Weeks 6–8)
| ID | Task | Squad | Size | Depends on |
|----|------|-------|------|------------|
| P3-001 | Refactor clustering algorithms to use HDBSCAN | ML | M | P2-003 |
| P3-002 | Implement Darts ARIMA & ExponentialSmoothing forecasting | ML | M | P3-001 |
| P3-003 | Implement NeuralForecast LSTM & Transformer models | ML | L | P3-002 |
| P3-004 | Implement Ensemble forecasting weights evaluator | ML | M | P3-003 |
| P3-005 | Implement Peak Day Predictor and Mainstream ETA Calculator | ML | M | P3-004 |
| P3-006 | Implement PyOD IsolationForest, KNN, and LOF anomaly detector | ML | L | P1-003 |
| P3-007 | Implement PyTorch Geometric GraphSAGE for community detection | ML | L | P1-004 |
| P3-008 | Implement critical path propagation analysis (Dijkstra) | ML | M | P3-007 |

---

## Phase 4 — Distributed Infra (Weeks 9–12)
| ID | Task | Squad | Size | Depends on |
|----|------|-------|------|------------|
| P4-001 | Ray cluster distributed task orchestration setup | Infra | L | P3-005 |
| P4-002 | WebSocket handlers (`subscribe_trend`, dynamic broadcasts) | Backend | L | P1-008 |
| P4-003 | Multi-region GKE routing failovers configuration | Infra | M | P4-001 |

---

## Phase 5 — QA + Launch (Weeks 13–16)
| ID | Task | Squad | Size | Depends on |
|----|------|-------|------|------------|
| P5-001 | Add React UI Component-level tests (Vitest/DOM) | Frontend | M | TD-002 |
| P5-002 | Playwright E2E and Lighthouse performance audits | Frontend | M | P5-001 |
| P5-003 | Full system stress, load, and penetration testing | QA/Infra | L | P4-003 |

---

## Tech Debt — P2 (fix during relevant phase)
| ID | Issue | File | Fix |
|----|-------|------|-----|
| TD-004 | TypeScript `any` type overrides | Next.js Components | Replace all instances of `any` with strong type declarations or generic models. |
| TD-005 | Exceeded Function and File sizes | [detection.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/services/detection.py) | Extract utility methods to helper modules; split logic to conform to PEP-8 and line constraints. |
| TD-006 | Bare print statements in service modules | [llm_orchestration.py](file:///c:/Users/hp/Desktop/Nexus_Academics/Foresight.ai/backend/app/services/llm_orchestration.py) | Refactor `print()` outputs to use structured `logger.error` operations. |
