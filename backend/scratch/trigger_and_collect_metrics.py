import os
os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
# Share local file-based SQLite db between script database session and forecasting service
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///verify_test.db"

import asyncio
import uuid
import datetime
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool
import dotenv

import sys
# Add parent directory to sys.path to locate the app module
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

# Load environment variables
dotenv.load_dotenv(dotenv_path=os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.env")))

from app.db.database import Base, get_db
from app.models.database import Trend, Signal, SpreadStage, PlatformType
from app.services.forecasting import ForecastingService
from app.main import app

async def run_metrics_verification():
    print("==================================================")
    print("Starting Prometheus Metrics Verification Test")
    print("==================================================")
    
    # 1. Setup isolated database and client
    db_url = os.environ["DATABASE_URL"]
    engine = create_async_engine(
        db_url,
        echo=False,
        connect_args={"check_same_thread": False},
    )
    test_session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with test_session_factory() as db_session:
        async def override_get_db():
            yield db_session

        app.dependency_overrides[get_db] = override_get_db
        transport = ASGITransport(app=app)
        
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            # 2. Register test user to get token
            print("Registering test user...")
            resp = await client.post(
                "/api/auth/register",
                json={
                    "email": "verify@foresight.ai",
                    "username": "verifyuser",
                    "password": "VerifyPass123!",
                    "full_name": "Verify User",
                },
            )
            token = resp.json()["access_token"]
            auth_headers = {"Authorization": f"Bearer {token}"}
            
            # 3. Create dummy Trend and at least 5 Signals to trigger forecasting service
            print("Inserting dummy trend and signals...")
            trend_id = uuid.uuid4()
            trend = Trend(
                id=trend_id,
                topic="DeFi Yield Farming Attack Vectors",
                description="Exploit vectors regarding decentralized finance yield farming smart contracts.",
                stage=SpreadStage.EMERGING,
                confidence=0.90,
                signal_count=5,
                velocity=4.5,
                keywords=["defi", "exploit", "finance"]
            )
            db_session.add(trend)
            
            # Add 5 signals with daily spacing
            now = datetime.datetime.now(datetime.timezone.utc)
            for i in range(5):
                sig = Signal(
                    id=uuid.uuid4(),
                    trend_id=trend_id,
                    text=f"Exploit discussion in DeFi yield farm contract #{i} on social media.",
                    platform=PlatformType.TWITTER,
                    sentiment="negative",
                    created_at=now - datetime.timedelta(days=5 - i)
                )
                db_session.add(sig)
            
            await db_session.commit()
            
            # 4. Trigger forecasting service directly to generate Ray/fallback metrics
            print("Running forecasting service...")
            await ForecastingService(min_data_points=3).generate_trend_forecast(str(trend_id))
            
            print(f"Triggering comparison API for trend {trend_id} (runs MiroFish)...")
            comp_resp = await client.get(f"/api/trends/{trend_id}/comparison", headers=auth_headers)
            print(f"Comparison API response status: {comp_resp.status_code}")
            
            # 5. Fetch Prometheus metrics
            print("Fetching Prometheus /metrics endpoint...")
            metrics_resp = await client.get("/metrics")
            
            print("\n==================================================")
            print("RAW METRICS RESPONSE FROM /metrics:")
            print("==================================================")
            
            # Parse and print only the lines of interest to keep output concise but fully detailed
            metrics_text = metrics_resp.text
            interesting_prefixes = [
                "ray_task_execution_seconds",
                "ray_task_fallback_total",
                "mirofish_queue_depth",
                "mirofish_simulation_duration_seconds",
                "mirofish_llm_calls_total"
            ]
            for line in metrics_text.splitlines():
                if any(line.startswith(prefix) for prefix in interesting_prefixes) or "# HELP" in line or "# TYPE" in line:
                    if any(prefix in line for prefix in interesting_prefixes):
                        print(line)
            
            print("==================================================")

    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(run_metrics_verification())
