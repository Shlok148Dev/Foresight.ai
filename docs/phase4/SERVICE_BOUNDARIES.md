# Service Boundaries — Foresight Phase 4

This document defines the architectural boundaries, service responsibilities, communication channels, and database access patterns for the decomposed Foresight microservices.

```mermaid
graph TD
    Ingestion[Ingestion Service] -->|raw-signals| Kafka((Kafka Broker))
    Kafka --> Processing[Processing/Clustering Service]
    Processing -->|detected-trends| Kafka
    Kafka --> Forecasting[Forecasting Service]
    Forecasting -->|trend-forecasts| Kafka
    Kafka --> Propagation[Propagation GNN Service]
    API_Gateway[API Gateway / API Service] -->|Reads| DB[(Database)]
    Processing -->|Writes| DB
    Forecasting -->|Writes| DB
    Propagation -->|Writes| DB
```

---

## 1. Service Definitions & Responsibilities

### Ingestion Service
* **Role**: Collects raw social data from external platforms (Reddit, Twitter, Discord, HackerNews, ProductHunt, YouTube, TikTok, and stubs).
* **DB Read/Write**: **None** (Writes exclusively to Kafka; reads only configurations/stubs).
* **Deduplication**: Uses Redis cache to deduplicate signal IDs.
* **Outputs**: Publishes raw signal events to the `raw-signals` Kafka topic.

### Processing/Clustering Service
* **Role**: Clusters incoming signals using HDBSCAN and PyOD anomaly detection.
* **DB Read/Write**: **Write** access to `Trend` and `Signal` tables (creates new trends, associates signals).
* **Inputs**: Consumes from `raw-signals` topic.
* **Outputs**: Publishes `detected-trends` event containing the trend metadata and status to Kafka.

### Forecasting Service
* **Role**: Trains and runs the parallelized 6-model forecasting ensemble (ARIMA, Exponential Smoothing, Theta, Prophet, LSTM, Transformer).
* **DB Read/Write**: **Write** access to `Forecast` tables (saves forecasts and prediction outputs).
* **Inputs**: Consumes from `detected-trends` topic.
* **Outputs**: Publishes `trend-forecasts` event containing forecast results to Kafka.

### Propagation GNN Service
* **Role**: Builds community propagation graphs, runs GraphSAGE node influence training/inference, and computes critical path using Dijkstra.
* **DB Read/Write**: **Write** access to `Propagation` tables (saves graph nodes, edges, and critical path).
* **Inputs**: Consumes from `trend-forecasts` (or `detected-trends`) topic.
* **Outputs**: Publishes `propagation-analyzed` to Kafka.

### API Gateway / API Service
* **Role**: Main entrypoint for user authorization, trend listings, search, and WebSockets.
* **DB Read/Write**: **Read-Only** access to SQL Database for simple queries (e.g. `GET /api/trends`). Direct Kafka writes for ingestion triggers or user signals to ensure consistency and async decoupling.
* **WebSocket Feeds**: Manages live clients and broadcasts real-time feed updates.

---

## 2. Kafka Topic Contracts

| Topic Name | Producer Service | Consumer Services | Payload Schema Description |
| :--- | :--- | :--- | :--- |
| `raw-signals` | Ingestion Service | Processing Service | Raw text, platform source, timestamp, user metadata, signal ID |
| `detected-trends` | Processing Service | Forecasting Service, API Gateway | Trend ID, Topic name, initial confidence, list of associated signals |
| `trend-forecasts` | Forecasting Service | Propagation Service, API Gateway | Trend ID, virality score, list of 21-day predicted values per model |

---

## 3. Database Separation Policy
* **Writes**: Microservices own the writes for their specific tables.
* **Gateway Reads**: To minimize network overhead and duplicate database services in development, the API Gateway retains read-only direct connection to the SQLite/Postgres DB. Under load testing, consistency will be verified to ensure no stale data issues.
