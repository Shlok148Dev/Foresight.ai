import os
# Import statsforecast early to initialize OpenMP compatibility on Windows
try:
    from statsforecast import StatsForecast
    from statsforecast.models import Theta
except ImportError:
    pass

import sys
import uuid
import datetime
import asyncio
import traceback
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
import dotenv

# Load environment variables & paths
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
dotenv.load_dotenv(dotenv_path=os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.env")))
os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///adversarial_test.db"

from app.db.database import Base, get_db
from app.models.database import Trend, Signal, SpreadStage, PlatformType
from app.services.forecasting import ForecastingService
from app.main import app

async def run_adversarial_tests():
    print("==================================================")
    print("Starting Adversarial & Edge Case Input Testing")
    print("==================================================")

    # 1. Setup DB
    engine = create_async_engine(os.environ["DATABASE_URL"], echo=False, connect_args={"check_same_thread": False})
    test_session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with test_session_factory() as db_session:
        async def override_get_db():
            yield db_session

        app.dependency_overrides[get_db] = override_get_db
        transport = ASGITransport(app=app)
        
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            
            # --- AUTHENTICATION SETUP ---
            print("\n[Auth Setup]")
            u_id = uuid.uuid4().hex[:8]
            reg_resp = await client.post(
                "/api/auth/register",
                json={
                    "email": f"adversary_{u_id}@foresight.ai",
                    "username": f"adversary_{u_id}",
                    "password": "AdversaryPass123!",
                    "full_name": "Adversary Tester",
                },
            )
            token = reg_resp.json()["access_token"]
            auth_headers = {"Authorization": f"Bearer {token}"}
            print("Auth Setup Complete. Token retrieved.")

            # --- CASE 1: AUTHENTICATION EDGE CASES ---
            print("\n[Case 1: Auth Edge Cases]")
            try:
                # 1a. No Auth Header
                res = await client.get("/api/trends/", headers={})
                print(f"No Auth Header -> Status: {res.status_code} (Expected: 401)")
                
                # 1b. Malformed JWT
                res = await client.get("/api/trends/", headers={"Authorization": "Bearer malformed_token_123"})
                print(f"Malformed JWT -> Status: {res.status_code} (Expected: 401)")
                
                # 1c. Expired/Invalid Signature JWT
                res = await client.get("/api/trends/", headers={"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhZHZlcnNhcnkifQ.expiredsignature"})
                print(f"Invalid Signature JWT -> Status: {res.status_code} (Expected: 401)")
            except Exception as e:
                print(f"Case 1 Exception: {e}")
                traceback.print_exc()

            # --- CASE 2: SIGNAL INGESTION EDGE CASES ---
            print("\n[Case 2: Signal Ingestion Edge Cases]")
            try:
                # 2a. Extremely long content (10,000+ chars)
                long_text = "Foresight " * 1000
                res = await client.post(
                    "/api/signals/ingest",
                    headers=auth_headers,
                    json={"text": long_text, "platform": "twitter", "author": "long_poster"}
                )
                print(f"Extremely Long Content (10k chars) -> Status: {res.status_code}, Ingested ID: {res.json().get('id')}")

                # 2b. Empty text content
                res = await client.post(
                    "/api/signals/ingest",
                    headers=auth_headers,
                    json={"text": "", "platform": "twitter", "author": "empty_poster"}
                )
                print(f"Empty Content -> Status: {res.status_code}, Res: {res.json()}")

                # 2c. Malformed/Unexpected unicode (emojis and math symbols stream)
                unicode_text = "𝔉𝔬𝔯𝔢𝔰𝔦𝔤𝔥𝔱 AI 🚀 \u2605 \ud83d\ude00 \ud83d\ude01"
                res = await client.post(
                    "/api/signals/ingest",
                    headers=auth_headers,
                    json={"text": unicode_text, "platform": "reddit", "author": "unicode_poster"}
                )
                print(f"Malformed/Unexpected Unicode -> Status: {res.status_code}, Ingested length: {len(res.json().get('text', ''))}")

                # 2d. Timestamp in the future (Year 2030)
                res = await client.post(
                    "/api/signals/ingest",
                    headers=auth_headers,
                    json={
                        "text": "Future tech prediction signals.",
                        "platform": "twitter",
                        "metadata": {"created_at": "2030-12-31T23:59:59"}
                    }
                )
                print(f"Timestamp in Future -> Status: {res.status_code}, Ingested ID: {res.json().get('id')}")
            except Exception as e:
                print(f"Case 2 Exception: {e}")
                traceback.print_exc()

            # --- CASE 3: CLUSTERING & TREND ACCESS EDGE CASES ---
            print("\n[Case 3: Clustering & Trend Access Edge Cases]")
            try:
                # 3a. Fetch non-existent trend ID
                non_existent_id = uuid.uuid4()
                res = await client.get(f"/api/trends/{non_existent_id}", headers=auth_headers)
                print(f"Get Non-existent Trend ID -> Status: {res.status_code} (Expected: 404), Res: {res.json()}")

                # 3b. Fetch comparison for non-existent trend ID
                res = await client.get(f"/api/trends/{non_existent_id}/comparison", headers=auth_headers)
                print(f"Get Comparison for Non-existent Trend -> Status: {res.status_code} (Expected: 404), Res: {res.json()}")
            except Exception as e:
                print(f"Case 3 Exception: {e}")
                traceback.print_exc()

            # --- CASE 4: FORECASTING EDGE CASES (Zero Variance & Sudden Drop to Zero) ---
            print("\n[Case 4: Forecasting Edge Cases]")
            try:
                # 4a. Zero Variance Time Series (Exactly 1 signal count every day)
                zero_var_trend_id = uuid.uuid4()
                zero_var_trend = Trend(
                    id=zero_var_trend_id,
                    topic="Zero Variance Trend",
                    description="Zero variance signals testing.",
                    stage=SpreadStage.EMERGING,
                    confidence=0.8,
                    signal_count=10,
                    velocity=1.0,
                )
                db_session.add(zero_var_trend)

                now = datetime.datetime.now(datetime.timezone.utc)
                for i in range(15):  # 15 days, 1 signal per day
                    sig = Signal(
                        id=uuid.uuid4(),
                        trend_id=zero_var_trend_id,
                        text="Flatline signal.",
                        platform=PlatformType.TWITTER,
                        sentiment="neutral",
                        created_at=now - datetime.timedelta(days=15 - i)
                    )
                    db_session.add(sig)

                await db_session.commit()

                print("Running forecasting service for Zero Variance Trend...")
                res_forecast = await ForecastingService(min_data_points=3).generate_trend_forecast(str(zero_var_trend_id))
                if res_forecast:
                    print(f"Zero Variance Forecast Outcome -> Status: {res_forecast.get('status')}, Mainstream ETA: {res_forecast.get('mainstream_eta')}")
                else:
                    print("Zero Variance Forecast Outcome -> None returned (possibly insufficient data/skipped)")
            except Exception as e:
                print(f"Case 4a Zero Variance Exception: {e}")
                traceback.print_exc()

            try:
                # 4b. Sudden Drop to Zero Series (gaps in signal history)
                drop_trend_id = uuid.uuid4()
                drop_trend = Trend(
                    id=drop_trend_id,
                    topic="Sudden Drop Trend",
                    description="Sudden drop signals testing.",
                    stage=SpreadStage.EMERGING,
                    confidence=0.8,
                    signal_count=10,
                    velocity=1.0,
                )
                db_session.add(drop_trend)

                # 5 signals, then 5 days gap, then 1 signal
                for i in range(5):
                    sig = Signal(
                        id=uuid.uuid4(),
                        trend_id=drop_trend_id,
                        text="Active signal.",
                        platform=PlatformType.TWITTER,
                        sentiment="neutral",
                        created_at=now - datetime.timedelta(days=10 - i)
                    )
                    db_session.add(sig)
                
                sig_gap = Signal(
                    id=uuid.uuid4(),
                    trend_id=drop_trend_id,
                    text="Gap signal.",
                    platform=PlatformType.TWITTER,
                    sentiment="neutral",
                    created_at=now
                )
                db_session.add(sig_gap)
                await db_session.commit()

                print("Running forecasting service for Sudden Drop Trend...")
                res_drop_forecast = await ForecastingService(min_data_points=3).generate_trend_forecast(str(drop_trend_id))
                if res_drop_forecast:
                    print(f"Sudden Drop Forecast Outcome -> Status: {res_drop_forecast.get('status')}, Mainstream ETA: {res_drop_forecast.get('mainstream_eta')}")
                else:
                    print("Sudden Drop Forecast Outcome -> None returned (possibly insufficient data/skipped)")
            except Exception as e:
                print(f"Case 4b Sudden Drop Exception: {e}")
                traceback.print_exc()

            # --- CASE 5: MIROFISH SIMULATION EDGE CASES ---
            print("\n[Case 5: MiroFish Simulation Edge Cases]")
            try:
                # 5a. Trigger MiroFish comparison with extremely short/vague description
                vague_trend_id = uuid.uuid4()
                vague_trend = Trend(
                    id=vague_trend_id,
                    topic="A",
                    description="A",
                    stage=SpreadStage.EMERGING,
                    confidence=0.5,
                    signal_count=5,
                    velocity=1.0,
                    keywords=["A"]
                )
                db_session.add(vague_trend)
                await db_session.commit()
                
                print("Triggering MiroFish simulation for vague trend ID (topic='A')...")
                comp_resp = await client.get(f"/api/trends/{vague_trend_id}/comparison", headers=auth_headers)
                print(f"Vague Trend Comparison API -> Status: {comp_resp.status_code}")
                if comp_resp.status_code == 200:
                    sim_data = comp_resp.json()["simulated_social_reaction"]
                    print(f"Simulation completed. Virality: {sim_data.get('virality_coefficient')}, Timeline size: {len(sim_data.get('timeline', []))}")
            except Exception as e:
                print(f"Case 5 MiroFish Exception: {e}")
                traceback.print_exc()

            # --- CASE 6: WEBSOCKET ADVERSARIAL CASES ---
            print("\n[Case 6: WebSocket Adversarial Cases]")
            try:
                from fastapi.testclient import TestClient
                with TestClient(app) as test_client:
                    # Test connecting to signals websocket channel
                    with test_client.websocket_connect("/ws/signals") as websocket:
                        data = websocket.receive_json()
                        print(f"WS Connection Established -> Received: {data}")
                        
                        # Send ping message
                        websocket.send_text("ping")
                        reply = websocket.receive_text()
                        print(f"WS Sent 'ping' -> Received: '{reply}'")
                        
                        # Send adversarial garbage text to check for parser crashes
                        websocket.send_text("garbage_command_!!@@")
                        
                        # Send ping again to verify the loop is still active
                        websocket.send_text("ping")
                        reply2 = websocket.receive_text()
                        print(f"WS Sent adversarial payload, then 'ping' -> Received: '{reply2}'")
            except Exception as e:
                print(f"Case 6 WebSocket Exception: {e}")
                traceback.print_exc()

    # Cleanup DB
    await engine.dispose()
    print("\n==================================================")
    print("All Adversarial & Edge Case Tests Executed")
    print("==================================================")

if __name__ == "__main__":
    asyncio.run(run_adversarial_tests())
