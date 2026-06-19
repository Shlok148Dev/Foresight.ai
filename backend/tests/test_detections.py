"""
Foresight — Trends API Tests
=============================
Tests for trend CRUD endpoints.
"""

import pytest
import pytest_asyncio


@pytest.mark.asyncio
async def test_list_trends_requires_auth(client):
    """Trends endpoint requires authentication."""
    resp = await client.get("/api/trends/")
    assert resp.status_code == 401  # No auth header


@pytest.mark.asyncio
async def test_list_trends_empty(client, auth_headers):
    """Empty trend list returns proper structure."""
    resp = await client.get("/api/trends/", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["trends"] == []
    assert data["total"] == 0


@pytest.mark.asyncio
async def test_get_trend_not_found(client, auth_headers):
    """Getting non-existent trend returns 404."""
    resp = await client.get(
        "/api/trends/00000000-0000-0000-0000-000000000000",
        headers=auth_headers,
    )
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_get_trend_invalid_id(client, auth_headers):
    """Invalid UUID format returns 400."""
    resp = await client.get("/api/trends/not-a-uuid", headers=auth_headers)
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_trend_stage_summary(client, auth_headers):
    """Stage summary returns all stages with counts."""
    resp = await client.get("/api/trends/stages/summary", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "stages" in data
    assert "total" in data
    # All stages should be present
    for stage in ["embryonic", "emerging", "accelerating", "peaking", "declining"]:
        assert stage in data["stages"]


@pytest.mark.asyncio
async def test_run_trend_pipeline_empty(client, auth_headers):
    """Running pipeline with no signals returns zero trends."""
    resp = await client.post(
        "/api/trends/run-pipeline?window_hours=24",
        headers=auth_headers,
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "completed"
    assert data["trends_created"] == 0


@pytest.mark.asyncio
async def test_trend_stubs_501(client, auth_headers):
    """Route stubs return 501 not implemented."""
    for path in ["propagation"]:
        resp = await client.get(
            f"/api/trends/00000000-0000-0000-0000-000000000000/{path}",
            headers=auth_headers
        )
        assert resp.status_code == 501
        assert resp.json()["status"] == "not_implemented"

    # forecast is now implemented in Phase 2, returning 404 for non-existent trend
    resp = await client.get(
        "/api/trends/00000000-0000-0000-0000-000000000000/forecast",
        headers=auth_headers
    )
    assert resp.status_code == 404
