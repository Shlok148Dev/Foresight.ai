# Foresight AI — Sprint Board
Last updated: 2026-06-10

| ID | Task | Squad | Branch | PR | Status |
|----|------|-------|--------|----|--------|
| TD-001 | Remove hardcoded `DATABASE_URL` default value | Backend | `audit/phase-0` | - | todo |
| TD-002 | Add Next.js route error boundaries (`error.tsx`, `global-error.tsx`) | Frontend | `audit/phase-0` | - | todo |
| TD-003 | Configure Alembic migrations initialization | Backend | `audit/phase-0` | - | todo |
| P1-001 | Rename routes `/api/v1/detections` → `/api/trends` and align API | Backend | - | - | todo |
| P1-002 | Expose `/api/auth/logout` endpoint | Backend | - | - | todo |
| P1-003 | Add `anomalies` table and model maps | Backend | - | - | todo |
| P1-004 | Rename tables `detections` → `trends`, `simulations` → `propagations` | Backend | - | - | todo |
| P1-005 | Implement vector similarity queries via `pgvector` | ML | - | - | todo |
| P1-006 | Integrate FAISS CPU/GPU cache index | ML | - | - | todo |
| P1-007 | Implement Kafka Producer for `raw-signals` topic | Infra | - | - | todo |
| P1-008 | Implement Kafka Consumers for core ingestion pipelines | Infra | - | - | todo |
| P2-001 | Implement Redis Bloom Filters for signal deduplication | Backend | - | - | todo |
| P2-002 | Integrate 50+ signal scraping connectors | Backend | - | - | todo |
| P2-003 | Refactor NLP categories classifier | ML | - | - | todo |
| P3-001 | Replace DBSCAN with HDBSCAN clustering | ML | - | - | todo |
| P3-002 | Build Darts ARIMA forecasting models | ML | - | - | todo |
| P3-003 | Build NeuralForecast LSTM & Transformer models | ML | - | - | todo |
| P3-004 | Implement Ensemble forecasting weights evaluator | ML | - | - | todo |
| P3-005 | Implement Peak Day Predictor and Mainstream ETA Calculator | ML | - | - | todo |
| P3-006 | Build PyOD anomalies detection logic | ML | - | - | todo |
| P3-007 | Build GraphSAGE community detection workflows | ML | - | - | todo |
| P3-008 | Build critical path propagation (Dijkstra) | ML | - | - | todo |
| P4-001 | RAY cluster task orchestrator configuration | Infra | - | - | todo |
| P4-002 | Real-time WebSocket dynamic broadcast streams | Backend | - | - | todo |
| P4-003 | Multi-region GKE failovers | Infra | - | - | todo |
| P5-001 | Frontend React DOM component testing (Vitest) | Frontend | - | - | todo |
| P5-002 | Playwright E2E validations & Lighthouse optimizations | Frontend | - | - | todo |
| P5-003 | QA load testing and stress benchmarks | QA/Infra | - | - | todo |
| TD-004 | Remove TypeScript `any` types | Frontend | - | - | todo |
| TD-005 | Refactor `detection.py` and `run_detection_pipeline` line limits | Backend | - | - | todo |
| TD-006 | Replace print statements with structured logging in services | Backend | - | - | todo |
