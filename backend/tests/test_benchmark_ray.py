import asyncio
import os
import time
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from sqlalchemy import delete

from app.db.database import Base, async_session_factory, engine
from app.models.database import Anomaly, Forecast, PlatformType, Propagation, Signal, Trend
from app.services.forecasting import forecasting_service
from app.services.propagation import run_propagation_pipeline
from app.services.ray_config import init_ray, shutdown_ray


async def prep_test_data(trend_id):
    async with async_session_factory() as session:
        trend = Trend(
            id=trend_id,
            topic="Ray Benchmark Topic",
            stage="emerging",
            confidence=0.88,
            first_seen=datetime.now(timezone.utc) - timedelta(days=35),
            metadata_={"virality_score": 75},
        )
        session.add(trend)

        start_date = datetime.now(timezone.utc) - timedelta(days=35)
        signals = []
        for day in range(36):
            for _i in range(2):
                signals.append(
                    Signal(
                        id=uuid4(),
                        text="Benchmark signal data points for Ray performance testing",
                        platform=PlatformType.REDDIT,
                        created_at=start_date + timedelta(days=day),
                        trend_id=trend_id,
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


@pytest.mark.skipif(
    os.getenv("CI") == "true" and os.getenv("RUN_BENCHMARKS") != "true",
    reason="Skip resource-heavy Ray benchmark on CI to avoid locks",
)
@pytest.mark.asyncio
async def test_ray_benchmark():
    print("\n" + "=" * 60)
    print("FORESIGHT AI — RAY DISTRIBUTED PERFORMANCE BENCHMARK (RUNNING VIA PYTEST)")
    print("=" * 60)

    await clear_db()

    trend_ids = [uuid4() for _ in range(10)]
    for tid in trend_ids:
        await prep_test_data(tid)

    single_trend_id = str(trend_ids[0])

    print("\n--- PHASE 1: SINGLE-TREND TIMING COMPARISON ---")

    # Run 1: In-process (Ray Disabled)
    os.environ["RAY_DISABLED"] = "true"
    shutdown_ray()

    start_time = time.perf_counter()
    await forecasting_service.generate_trend_forecast(single_trend_id)
    await run_propagation_pipeline(single_trend_id)
    in_proc_duration = time.perf_counter() - start_time
    print(f"In-Process (Ray Disabled) Single Trend execution time: {in_proc_duration:.4f} seconds")

    # Run 2: Distributed (Ray Enabled)
    os.environ["RAY_DISABLED"] = "false"
    init_ray()

    # Warmup Ray
    await forecasting_service.generate_trend_forecast(single_trend_id)
    await run_propagation_pipeline(single_trend_id)

    start_time = time.perf_counter()
    await forecasting_service.generate_trend_forecast(single_trend_id)
    await run_propagation_pipeline(single_trend_id)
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
    print(
        f"In-Process 10 Concurrent Trends execution time: {in_proc_concurrent_duration:.4f} seconds"
    )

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
    print(
        "Ray Distributed 10 Concurrent Trends execution time: "
        f"{ray_concurrent_duration:.4f} seconds"
    )

    print("\n" + "=" * 60)
    print("BENCHMARK SUMMARY")
    print("=" * 60)
    print(f"Single-trend latency: In-process = {in_proc_duration:.3f}s | Ray = {ray_duration:.3f}s")
    print(
        "Concurrent throughput (10 trends): "
        f"In-process = {in_proc_concurrent_duration:.3f}s | "
        f"Ray = {ray_concurrent_duration:.3f}s"
    )
    speedup = (
        (in_proc_concurrent_duration / ray_concurrent_duration)
        if ray_concurrent_duration > 0
        else 0
    )
    print(f"Concurrent Speedup Factor: {speedup:.2f}x")
    print("=" * 60)

    shutdown_ray()
    assert True
