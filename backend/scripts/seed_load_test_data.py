import os
import sys
import uuid
import random
import datetime
import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

# Add backend to python path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.db.database import Base
from app.models.database import Trend, Signal, SpreadStage, PlatformType, Propagation

async def seed_data():
    db_url = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///locust_test.db")
    print(f"Seeding synthetic load-test data into {db_url}...")
    
    engine = create_async_engine(db_url, echo=False, connect_args={"check_same_thread": False})
    session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with engine.begin() as conn:
        # Create all tables cleanly
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
        
    async with session_factory() as session:
        topics = [
            "Edge AI Model Distillation", "Post-Quantum Cryptography Migrations",
            "Decentralized Social Protocols", "Carbon-Negative Concrete Materials",
            "Thermonuclear Fusion Startups", "Neuromorphic Hardware chips",
            "Silicon Anode Solid-State Batteries", "Generative Synthetic Biology Enzymes",
            "Autonomous Swarm Agricultural Drones", "Zero-Knowledge Rollup Layer-3 Networks",
            "Spatial Computing Optoelectronic Sensors", "Self-Healing Smart Grid Software",
            "High-Temperature Superconductivity Materials", "DNA Data Storage Archival Units",
            "Vertical Farming Autonomous Harvesters", "Sub-Orbital Point-to-Point Logistics",
            "Microbial Fuel Cell Off-Grid Generators", "Graphene-Enhanced Conductors",
            "Bionic Exo-Skeleton Rehabilitation Orthotics", "Real-Time Translated Multi-Agent Negotiation"
        ]
        
        # Multiply topics to reach ~60 trends
        extended_topics = []
        for i in range(3):
            for t in topics:
                extended_topics.append(f"{t} (Cluster Group {i+1})")
                
        now = datetime.datetime.now(datetime.timezone.utc)
        
        for idx, topic in enumerate(extended_topics):
            trend_id = uuid.uuid4()
            stage = random.choice([
                SpreadStage.EMBRYONIC, SpreadStage.EMERGING, 
                SpreadStage.ACCELERATING, SpreadStage.PEAKING, SpreadStage.DECLINING
            ])
            sig_count = random.randint(10, 45)
            trend = Trend(
                id=trend_id,
                topic=topic,
                description=f"Synthetic tracking details for emerging trend: {topic}.",
                stage=stage,
                confidence=round(random.uniform(0.65, 0.98), 2),
                signal_count=sig_count,
                velocity=round(random.uniform(0.5, 4.5), 2),
                keywords=[topic.split()[0].lower(), "tech", "innovative"]
            )
            session.add(trend)
            
            # Add signals for each trend
            platforms = [PlatformType.TWITTER, PlatformType.REDDIT, PlatformType.DISCORD, PlatformType.HACKERNEWS, PlatformType.YOUTUBE, PlatformType.TIKTOK]
            for s_idx in range(sig_count):
                signal = Signal(
                    id=uuid.uuid4(),
                    trend_id=trend_id,
                    text=f"Synthetic signal instance #{s_idx} reporting rapid expansion and deployment of {topic} on public social networks.",
                    platform=random.choice(platforms),
                    sentiment=random.choice(["positive", "neutral", "negative"]),
                    created_at=now - datetime.timedelta(days=random.randint(0, 14), hours=random.randint(0, 23))
                )
                session.add(signal)
                
            # Add a mock propagation graph
            nodes = [
                {"id": "Twitter", "platform": "twitter", "influence": 0.85, "volume": 12.0, "first_seen_hours": 2.0},
                {"id": "Reddit", "platform": "reddit", "influence": 0.72, "volume": 8.0, "first_seen_hours": 6.0},
                {"id": "Discord", "platform": "discord", "influence": 0.64, "volume": 5.0, "first_seen_hours": 12.0}
            ]
            edges = [
                {"source": "Twitter", "target": "Reddit", "weight": 0.65, "delay_hours": 4.0},
                {"source": "Reddit", "target": "Discord", "weight": 0.45, "delay_hours": 6.0}
            ]
            propagation = Propagation(
                trend_id=trend_id,
                spread_path={
                    "nodes": nodes,
                    "edges": edges,
                    "algorithm": "graphsage"
                }
            )
            session.add(propagation)
            
        await session.commit()
    await engine.dispose()
    print(f"Successfully seeded {len(extended_topics)} trends and their associated signals/propagation graphs.")

if __name__ == "__main__":
    asyncio.run(seed_data())
