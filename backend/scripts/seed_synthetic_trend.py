#!/usr/bin/env python
import torch
import asyncio
import os
import sys
import math
import random
from uuid import uuid4
from datetime import datetime, timezone, timedelta
import numpy as np

# Adjust python path to find app module
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

# Ensure local test.db is targeted if DATABASE_URL is not set
if not os.environ.get("DATABASE_URL"):
    os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test.db?timeout=30"

from sqlalchemy import select
from app.db.database import async_session_factory, Base, engine
from app.models.database import Trend, Signal, PlatformType, Forecast, Propagation, Anomaly
from app.services.detection import hdbscan_cluster
from app.services.forecasting import forecasting_service
from app.services.propagation import run_propagation_pipeline
from app.services.anomaly_detection import detect_anomalies_for_trend

# Set random seed for reproducibility
random.seed(42)
np.random.seed(42)

async def seed_data():
    print("=" * 70)
    print("SEEDING SYNTHETIC DATA FOR FORESIGHT AI PIPELINE")
    print("=" * 70)
    
    # Initialize DB schema if not exists
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session_factory() as session:
        # 1. Clean old data to avoid cluttering test outputs
        print("Cleaning old data...")
        Base.metadata.clear()
        # Delete sequentially to satisfy foreign keys
        from sqlalchemy import delete
        await session.execute(delete(Anomaly))
        await session.execute(delete(Propagation))
        await session.execute(delete(Forecast))
        await session.execute(delete(Signal))
        await session.execute(delete(Trend))
        await session.commit()
        print("Database cleared successfully.\n")

        # 2. Create the target Trend
        trend_id = uuid4()
        topic = "Quantum Qubit Coherence Scaling"
        trend = Trend(
            id=trend_id,
            topic=topic,
            stage="emerging",
            confidence=0.88,
            first_seen=datetime.now(timezone.utc) - timedelta(days=25),
            metadata_={"virality_score": 75}
        )
        session.add(trend)
        print(f"Created Trend: '{topic}' [ID: {trend_id}]")

        # 3. Generate 25 days of signal history using a logistic curve
        # Curve: V(t) = L / (1 + e^-k(t-t0)) + baseline
        # Standard upward curve that plateaus around day 18-20
        L = 35.0
        k = 0.35
        t0 = 12.0
        baseline = 3
        
        start_date = datetime.now(timezone.utc) - timedelta(days=25)
        signals_to_add = []
        
        # We also want to distribute signals across 3 communities on 3 platforms:
        # reddit: r/quantum
        # twitter: @physicists
        # discord: #q-research
        platforms_info = [
            (PlatformType.REDDIT, "reddit_r_quantum"),
            (PlatformType.TWITTER, "twitter_physicists"),
            (PlatformType.DISCORD, "discord_q-research")
        ]

        print("Generating 25 days of synthetic signals (Logistic curve: growth -> plateau)...")
        total_signals = 0
        daily_volumes = []
        
        for day in range(26):
            current_day_date = start_date + timedelta(days=day)
            # Logistic daily volume calculation
            val = L / (1.0 + math.exp(-k * (day - t0))) + baseline
            # Add some minor daily variance
            daily_vol = int(val + random.randint(-2, 2))
            daily_vol = max(1, daily_vol)
            daily_volumes.append((current_day_date.date().isoformat(), daily_vol))
            
            # Generate daily signals
            for s_idx in range(daily_vol):
                platform, community = random.choice(platforms_info)
                
                # Dynamic text generation to simulate a cohesive topic
                texts = [
                    f"Incredible progress in qubit coherence times! Superconducting quantum chip achieves scaling milestones in {community}.",
                    f"New topological qubit architecture solves error correction bottlenecks, quantum supremacy approaching in {community}.",
                    f"Research paper reveals breakthrough in scaling quantum coherence via spin qubits on silicon.",
                    f"Quantum computing startup claims stable logical qubits. Massive step for coherence times.",
                    f"Debate on quantum scaling: are superconducting qubits truly ready for commercial production?"
                ]
                text = random.choice(texts) + f" [Sig {s_idx} / Day {day}]"
                
                # Add temporal offset within the day
                hour_offset = random.randint(0, 23)
                minute_offset = random.randint(0, 59)
                sig_time = current_day_date.replace(hour=hour_offset, minute=minute_offset)
                
                signal = Signal(
                    id=uuid4(),
                    text=text,
                    platform=platform,
                    author=f"user_{random.randint(100, 999)}",
                    author_followers=random.randint(50, 10000),
                    created_at=sig_time,
                    ingested_at=sig_time + timedelta(seconds=30),
                    metadata_={"community": community},
                    trend_id=trend_id
                )
                signals_to_add.append(signal)
                total_signals += 1

        session.add_all(signals_to_add)
        await session.commit()
        print(f"Seeded {total_signals} signals linked to trend '{topic}'.")
        print("Daily volume curve generated:")
        for date_str, vol in daily_volumes:
            bar = "#" * int(vol // 2)
            print(f"  {date_str}: {vol:02d} {bar}")
        print("\n")

        # 4. Demonstrate HDBSCAN Clustering
        print("=" * 70)
        print("STAGE 1: HDBSCAN CLUSTERING VERIFICATION")
        print("=" * 70)
        # Fetch signal texts and simulate TF-IDF representations
        # For simplicity, we construct TF-IDF bag-of-words manually
        seed_vectors = []
        for s in signals_to_add[:15]:
            # Simple TF-IDF proxy: count occurrences of key words
            vec = {}
            for word in ["qubit", "quantum", "coherence", "scaling", "topological", "error"]:
                if word in s.text.lower():
                    vec[word] = 1.0
            seed_vectors.append(vec)
        
        # Add some unrelated noise signals
        noise_vecs = [
            {"cooking": 1.0, "recipe": 1.0},
            {"football": 1.0, "goal": 1.0},
            {"gardening": 1.0, "plants": 1.0}
        ]
        test_vectors = seed_vectors + noise_vecs
        labels = hdbscan_cluster(test_vectors, min_cluster_size=2)
        print(f"HDBSCAN clustering output labels for {len(test_vectors)} vectors (min_cluster_size=2):")
        labels_list = labels.tolist() if hasattr(labels, "tolist") else list(labels)
        print(f"Labels: {labels_list}")
        print(f"Successfully identified {len(set(labels)) - (1 if -1 in labels else 0)} clusters. (Label -1 = noise outlier)")
        print("\n")

        # 5. Run Forecasting Pipeline
        print("=" * 70)
        print("STAGE 2: ENSEMBLE FORECASTING (Statistical + Neural)")
        print("=" * 70)
        print("Running forecasting pipeline...")
        await forecasting_service.generate_trend_forecast(str(trend_id))
        
        # Fetch the results from database
        fc_res = await session.execute(
            select(Forecast).where(Forecast.trend_id == trend_id).order_by(Forecast.forecast_date.asc())
        )
        forecasts = fc_res.scalars().all()
        print(f"Successfully generated {len(forecasts)} forecasts. Displaying breakdown:")
        models_present = set()
        for f in forecasts[:10]: # Print first 10 forecast points
            print(f"  Date: {f.forecast_date.date()} | Predicted Volume: {f.predicted_mentions:.2f} | Model: '{f.model_version}'")
            models_present.add(f.model_version)
        print(f"  Total distinct models contributing to forecasting: {models_present}")
        print("\n")

        # 6. Run GNN Propagation Graph Pipeline
        print("=" * 70)
        print("STAGE 3: GNN PROPAGATION GRAPH & INFLUENCE")
        print("=" * 70)
        print("Running GNN and Dijkstra shortest path pipeline...")
        prop_data = await run_propagation_pipeline(str(trend_id))
        
        print("Generated Nodes (Granular Sub-communities scored via GraphSAGE):")
        for node in prop_data["nodes"]:
            print(f"  Community ID: {node['id']:<25} | Platform: {node['platform']:<10} | Volume: {node['volume']:<4} | GraphSAGE Influence: {node['influence']:.3f}")
            
        print("\nGenerated Edges (Cascade directions & Critical Paths):")
        critical_edges = []
        for edge in prop_data["edges"][:15]: # Show first 15 edges
            crit_label = " [CRITICAL]" if edge.get("is_critical") else ""
            print(f"  {edge['source']} ---> {edge['target']} (weight: {edge['weight']}){crit_label}")
            if edge.get("is_critical"):
                critical_edges.append(edge)
        
        if len(prop_data["edges"]) > 15:
            print(f"  ... and {len(prop_data['edges']) - 15} more edges.")
            
        print(f"\nDijkstra Critical Path highlights: {len(critical_edges)} critical edges found.")
        print("\n")

        # 7. Run Anomaly Detection Pipeline
        print("=" * 70)
        print("STAGE 4: PYOD ENSEMBLE ANOMALY DETECTION")
        print("=" * 70)
        print("Running PyOD anomaly detection...")
        anomaly_rec = await detect_anomalies_for_trend(str(trend_id))
        
        if anomaly_rec:
            print(f"🚨 ANOMALY FLAGGED!")
            print(f"  Type: {anomaly_rec.anomaly_type.upper()}")
            print(f"  Confidence Score: {anomaly_rec.confidence * 100:.1f}%")
            print(f"  Magnitude: {anomaly_rec.magnitude:.2f} standard deviations")
            print(f"  Observed: {anomaly_rec.observed_value} vs Baseline: {anomaly_rec.baseline_value}")
        else:
            print("No anomalies flagged. Trend is stable.")
        print("=" * 70)

if __name__ == "__main__":
    asyncio.run(seed_data())
