from prometheus_client import Counter, Histogram, Gauge
import time
from fastapi import Request

# Metrics
signals_ingested = Counter("signals_ingested_total", "Total signals ingested")
trends_detected = Counter("trends_detected_total", "Total trends detected")
forecasts_generated = Counter("forecasts_generated_total", "Total forecasts generated")

signal_processing_time = Histogram("signal_processing_seconds", "Signal processing time")
forecast_latency = Histogram("forecast_latency_seconds", "Forecast generation latency")

active_trends = Gauge("active_trends", "Number of active trends")
kafka_lag = Gauge("kafka_lag", "Kafka consumer lag")

# --- Ray Monitoring Metrics (Phase 4 Task D2) ---
# Per-model Ray task execution time and type (ray vs in_process fallback)
ray_task_execution_seconds = Histogram(
    "ray_task_execution_seconds",
    "Ray task execution latency in seconds",
    ["model_name", "execution_type"]
)

# Ray task fallback count (countable event for GNN and other fallback instances)
ray_task_fallback_total = Counter(
    "ray_task_fallback_total",
    "Total count of Ray task execution fallbacks to in-process execution",
    ["model_name"]
)

# Ray cluster resource utilization mocks/gauges
ray_worker_cpu_utilization = Gauge(
    "ray_worker_cpu_utilization",
    "Ray cluster worker CPU utilization percentage",
    ["worker_ip"]
)
ray_worker_memory_utilization = Gauge(
    "ray_worker_memory_utilization",
    "Ray cluster worker memory utilization percentage",
    ["worker_ip"]
)

# --- MiroFish Monitoring Metrics (Phase 4 Task D2) ---
mirofish_queue_depth = Gauge(
    "mirofish_queue_depth",
    "Current MiroFish simulation queue depth"
)
mirofish_simulation_duration_seconds = Histogram(
    "mirofish_simulation_duration_seconds",
    "MiroFish simulation duration in seconds"
)
mirofish_llm_calls_total = Counter(
    "mirofish_llm_calls_total",
    "Total LLM API calls made by MiroFish simulation"
)


async def add_metrics(request: Request, call_next):
    start = time.time()
    response = await call_next(request)
    duration = time.time() - start

    # Record metrics
    if request.url.path == "/signals/ingest":
        signals_ingested.inc()
        signal_processing_time.observe(duration)

    return response
