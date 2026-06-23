import torch
import os
import sys
os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
import asyncio
import time
from uuid import uuid4
from datetime import datetime, timezone, timedelta

# Adjust python path to find app module
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

# Ensure local test.db is targeted if DATABASE_URL is not set
if not os.environ.get("DATABASE_URL"):
    os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test.db?timeout=30"

from sqlalchemy import delete
from app.db.database import async_session_factory, Base, engine
from app.models.database import Trend, Signal, PlatformType, Forecast, Propagation, Anomaly
from app.services.forecasting import forecasting_service
from app.services.propagation import run_propagation_pipeline
from app.services.ray_config import shutdown_ray

async def prep_test_data(trend_id):
    async with async_session_factory() as session:
        trend = Trend(
            id=trend_id,
            topic="Ray Benchmark Topic",
            stage="emerging",
            confidence=0.88,
            first_seen=datetime.now(timezone.utc) - timedelta(days=35),
            metadata_={"virality_score": 75}
        )
        session.add(trend)
        
        start_date = datetime.now(timezone.utc) - timedelta(days=35)
        signals = []
        # Generate 35 days of signal history to ensure all models (Theta, Exponential Smoothing, LSTM, TFT, ARIMA) run.
        # Darts ARIMA requires 30 points, neural models require 14. 35 is safe.
        for day in range(36):
            # 2 signals per day
            for i in range(2):
                signals.append(
                    Signal(
                        id=uuid4(),
                        text="Benchmark signal data points for Ray performance testing",
                        platform=PlatformType.REDDIT,
                        created_at=start_date + timedelta(days=day),
                        trend_id=trend_id
                    )
                )
        session.add_all(signals)
        await session.commit()

async def clear_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with async_session_factory() as session:
        await session.execute(delete(Anomaly))
        await session.execute(delete(Propagation))
        await session.execute(delete(Forecast))
        await session.execute(delete(Signal))
        await session.execute(delete(Trend))
        await session.commit()

async def main():
    print("=" * 60)
    print("FORESIGHT AI — RAY DISTRIBUTED PERFORMANCE BENCHMARK")
    print("=" * 60)
    
    # 1. Setup DB
    await clear_db()
    
    trend_ids = [uuid4() for _ in range(10)]
    for tid in trend_ids:
        await prep_test_data(tid)
    
    single_trend_id = str(trend_ids[0])
    
    print("\n--- PHASE 1: SINGLE-TREND TIMING COMPARISON ---")
    
    # Run 1: In-process (Ray Disabled)
    os.environ["RAY_DISABLED"] = "true"
    # Ensure any active Ray cluster is shut down to force fallback
    shutdown_ray()
    
    start_time = time.perf_counter()
    res_in_proc = await forecasting_service.generate_trend_forecast(single_trend_id)
    gnn_in_proc = await run_propagation_pipeline(single_trend_id)
    in_proc_duration = time.perf_counter() - start_time
    print(f"In-Process (Ray Disabled) Single Trend execution time: {in_proc_duration:.4f} seconds")
    
    # Run 2: Distributed (Ray Enabled)
    os.environ["RAY_DISABLED"] = "false"
    # Re-initialize Ray
    from app.services.ray_config import init_ray
    init_ray()
    
    # Warmup Ray
    await forecasting_service.generate_trend_forecast(single_trend_id)
    await run_propagation_pipeline(single_trend_id)
    
    start_time = time.perf_counter()
    res_ray = await forecasting_service.generate_trend_forecast(single_trend_id)
    gnn_ray = await run_propagation_pipeline(single_trend_id)
    ray_duration = time.perf_counter() - start_time
    print(f"Ray Distributed Single Trend execution time: {ray_duration:.4f} seconds")
    
    print("\n--- PHASE 2: 10 CONCURRENT TRENDS TIMING COMPARISON ---")
    
    # Run 1: In-process (Ray Disabled)
    os.environ["RAY_DISABLED"] = "true"
    shutdown_ray()
    
    start_time = time.perf_counter()
    tasks_in_proc = []
    for tid in trend_ids:
        tasks_in_proc.append(forecasting_service.generate_trend_forecast(str(tid)))
        tasks_in_proc.append(run_propagation_pipeline(str(tid)))
    await asyncio.gather(*tasks_in_proc)
    in_proc_concurrent_duration = time.perf_counter() - start_time
    print(f"In-Process 10 Concurrent Trends execution time: {in_proc_concurrent_duration:.4f} seconds")
    
    # Run 2: Distributed (Ray Enabled)
    os.environ["RAY_DISABLED"] = "false"
    init_ray()
    
    start_time = time.perf_counter()
    tasks_ray = []
    for tid in trend_ids:
        tasks_ray.append(forecasting_service.generate_trend_forecast(str(tid)))
        tasks_ray.append(run_propagation_pipeline(str(tid)))
    await asyncio.gather(*tasks_ray)
    ray_concurrent_duration = time.perf_counter() - start_time
    print(f"Ray Distributed 10 Concurrent Trends execution time: {ray_concurrent_duration:.4f} seconds")
    
    print("\n" + "=" * 60)
    print("BENCHMARK SUMMARY")
    print("=" * 60)
    print(f"Single-trend latency: In-process = {in_proc_duration:.3f}s | Ray = {ray_duration:.3f}s")
    print(f"Concurrent throughput (10 trends): In-process = {in_proc_concurrent_duration:.3f}s | Ray = {ray_concurrent_duration:.3f}s")
    speedup = (in_proc_concurrent_duration / ray_concurrent_duration) if ray_concurrent_duration > 0 else 0
    print(f"Concurrent Speedup Factor: {speedup:.2f}x")
    print("=" * 60)
    
    shutdown_ray()

if __name__ == "__main__":
    asyncio.run(main())
