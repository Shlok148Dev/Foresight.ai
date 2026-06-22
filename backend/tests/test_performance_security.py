"""
Foresight — Performance & Security Tests
==========================================
Phase 1C/D: API response time, concurrent load, and security header checks.
"""

import asyncio
import time

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app.db.database import Base, get_db
from app.main import app


@pytest.fixture(scope="function")
def anyio_backend():
    return "asyncio"


@pytest_asyncio.fixture(scope="function")
async def client():
    """HTTP test client with isolated in-memory SQLite to avoid file-locking."""
    engine = create_async_engine(
        "sqlite+aiosqlite://",
        echo=False,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    test_session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async def override_get_db():
        async with test_session_factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_db] = override_get_db
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac

    app.dependency_overrides.clear()
    await engine.dispose()


async def _get_token(client: AsyncClient, tag: str) -> str:
    import uuid

    unique_tag = f"{tag}_{uuid.uuid4().hex[:8]}"
    email = f"perf_{unique_tag}@foresight.ai"
    await client.post(
        "/api/auth/register",
        json={"email": email, "password": "PerfTest123!", "username": f"perf_{unique_tag}"},
    )
    resp = await client.post(
        "/api/auth/login",
        json={"email": email, "password": "PerfTest123!"},
    )
    return resp.json()["access_token"]


# ── Performance Tests ─────────────────────────────────────────────


@pytest.mark.asyncio
async def test_health_response_time(client):
    """Health endpoint must respond in < 1000ms (lenient in CI)."""
    import os

    is_ci = os.getenv("CI") == "true"
    limit = 3000 if is_ci else 1000
    start = time.perf_counter()
    resp = await client.get("/health")
    elapsed_ms = (time.perf_counter() - start) * 1000

    assert resp.status_code == 200
    assert elapsed_ms < limit, f"Health check took {elapsed_ms:.1f}ms (limit: {limit}ms)"


@pytest.mark.asyncio
async def test_login_response_time(client):
    """Login endpoint must respond in < 8000ms (lenient in CI)."""
    import os

    is_ci = os.getenv("CI") == "true"
    limit = 15000 if is_ci else 8000
    email = "perf_login@foresight.ai"
    await client.post(
        "/api/auth/register",
        json={"email": email, "password": "PerfTest123!", "username": "perf_login"},
    )
    start = time.perf_counter()
    resp = await client.post(
        "/api/auth/login",
        json={"email": email, "password": "PerfTest123!"},
    )
    elapsed_ms = (time.perf_counter() - start) * 1000

    assert resp.status_code == 200
    assert elapsed_ms < limit, f"Login took {elapsed_ms:.1f}ms (limit: {limit}ms)"


@pytest.mark.asyncio
async def test_signals_list_response_time(client):
    """Signals list must respond in < 5000ms (lenient in CI)."""
    import os

    is_ci = os.getenv("CI") == "true"
    limit = 10000 if is_ci else 5000
    token = await _get_token(client, "list_time")
    headers = {"Authorization": f"Bearer {token}"}

    start = time.perf_counter()
    resp = await client.get("/api/signals/", headers=headers)
    elapsed_ms = (time.perf_counter() - start) * 1000

    assert resp.status_code == 200
    assert elapsed_ms < limit, f"Signals list took {elapsed_ms:.1f}ms (limit: {limit}ms)"


@pytest.mark.asyncio
async def test_concurrent_requests(client):
    """Handle 10 concurrent signal ingest requests without errors."""
    token = await _get_token(client, "concurrent")
    headers = {"Authorization": f"Bearer {token}"}

    async def ingest(i: int):
        return await client.post(
            "/api/signals/ingest",
            json={
                "text": f"Concurrent test signal #{i} — AI trend growing.",
                "platform": "twitter",
            },
            headers=headers,
        )

    responses = await asyncio.gather(*[ingest(i) for i in range(10)])
    statuses = [r.status_code for r in responses]
    failed = [s for s in statuses if s not in (200, 201, 429)]
    assert not failed, f"Unexpected failures in concurrent test: {failed}"


# ── Security Header Tests ─────────────────────────────────────────


@pytest.mark.asyncio
async def test_security_headers_present(client):
    """All OWASP security headers must be present."""
    resp = await client.get("/health")
    headers = resp.headers

    required = [
        "x-content-type-options",
        "x-frame-options",
        "x-xss-protection",
        "referrer-policy",
    ]
    missing = [h for h in required if h not in headers]
    assert not missing, f"Missing security headers: {missing}"


@pytest.mark.asyncio
async def test_no_server_banner(client):
    """Server header should not expose version info."""
    resp = await client.get("/health")
    server = resp.headers.get("server", "")
    assert "uvicorn" not in server.lower() or server == "", f"Server banner exposes info: {server}"


@pytest.mark.asyncio
async def test_auth_rejects_bad_token(client):
    """Requests with invalid JWT must return 401."""
    headers = {"Authorization": "Bearer this.is.not.a.valid.token"}
    resp = await client.get("/api/signals/", headers=headers)
    assert resp.status_code in (401, 403)


@pytest.mark.asyncio
async def test_auth_rejects_no_token(client):
    """Requests with no JWT must return 401 or 403."""
    resp = await client.get("/api/signals/")
    assert resp.status_code in (401, 403)


@pytest.mark.asyncio
async def test_input_validation_rejects_short_signal(client):
    """Signal text < 10 chars must be rejected."""
    token = await _get_token(client, "validation")
    headers = {"Authorization": f"Bearer {token}"}

    resp = await client.post(
        "/api/signals/ingest",
        json={"text": "short", "platform": "twitter"},
        headers=headers,
    )
    assert resp.status_code == 422 or resp.status_code == 400
