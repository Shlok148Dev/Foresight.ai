"""
Foresight — Monitoring Tests
"""

import pytest


@pytest.mark.asyncio
async def test_prometheus_metrics(client):
    resp = await client.get("/metrics")
    assert resp.status_code == 200
    assert "foresight_http_requests_total" in resp.text or "ray_task_execution_seconds" in resp.text
    assert "ray_task_execution_seconds" in resp.text
    assert "ray_task_fallback_total" in resp.text
    assert "mirofish_queue_depth" in resp.text
    assert "mirofish_simulation_duration_seconds" in resp.text
    assert "mirofish_llm_calls_total" in resp.text


@pytest.mark.asyncio
async def test_detailed_health(client):
    resp = await client.get("/health/detailed")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "healthy"
    assert "system" in data
    assert "cpu_percent" in data["system"]
    assert "memory_used_mb" in data["system"]
