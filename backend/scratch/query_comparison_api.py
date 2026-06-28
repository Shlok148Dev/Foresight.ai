import os
import sys
import json
import uuid
import asyncio
import dotenv

# Load environment
dotenv.load_dotenv(dotenv_path=os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.env")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.database import get_db, Base
from app.models.database import Trend, SpreadStage
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.pool import StaticPool

async def get_test_token(client):
    resp = await client.post(
        "/api/auth/register",
        json={
            "email": "api_test@foresight.ai",
            "username": "api_testuser",
            "password": "TestPass123!",
            "full_name": "API Test User",
        },
    )
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

async def run_query():
    # Setup clean in-memory sqlite db for test
    TEST_DB_URL = "sqlite+aiosqlite://"
    engine = create_async_engine(
        TEST_DB_URL,
        echo=False,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    test_session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with test_session_factory() as session:
        trend_id = uuid.uuid4()
        trend = Trend(
            id=trend_id,
            topic="Artificial Intelligence in Medicine",
            description="Clinical trials adoption of LLM agents for diagnostics scaling globally.",
            stage=SpreadStage.EMERGING,
            confidence=0.92,
            signal_count=24,
            velocity=4.1,
            keywords=["ai", "medicine", "clinical", "diagnostics"]
        )
        session.add(trend)
        await session.commit()

        # Define db override
        async def override_get_db():
            yield session

        app.dependency_overrides[get_db] = override_get_db
        transport = ASGITransport(app=app)
        
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            headers = await get_test_token(client)
            print("Invoking comparison API...")
            resp = await client.get(f"/api/trends/{trend_id}/comparison", headers=headers)
            print("\nAPI Response HTTP Status Code:", resp.status_code)
            print("\nActual Complete API Response JSON:")
            print(json.dumps(resp.json(), indent=2))

        app.dependency_overrides.clear()
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(run_query())
