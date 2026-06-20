import pytest
from uuid import uuid4
from datetime import datetime, timezone, timedelta
from sqlalchemy.future import select

from app.models.database import Signal, Trend, Propagation, PlatformType
from app.services.propagation import build_propagation_graph, save_propagation_graph

@pytest.mark.asyncio
async def test_propagation_graph_construction(db_session):
    trend_id = uuid4()
    trend = Trend(
        id=trend_id,
        topic="GNN Wave Inception",
        stage="emerging",
        confidence=0.8
    )
    db_session.add(trend)
    await db_session.commit()
    
    # Add signals in temporal order across 3 communities
    base_time = datetime.now(timezone.utc) - timedelta(days=2)
    sig_reddit = Signal(
        id=uuid4(),
        text="GNN wave starts on reddit",
        platform=PlatformType.REDDIT,
        created_at=base_time,
        trend_id=trend_id,
        metadata_={"subreddit": "machinelearning"}
    )
    sig_hn = Signal(
        id=uuid4(),
        text="GNN wave discussed on HN",
        platform=PlatformType.HACKERNEWS,
        created_at=base_time + timedelta(hours=6),
        trend_id=trend_id
    )
    sig_discord = Signal(
        id=uuid4(),
        text="GNN wave chats on discord",
        platform=PlatformType.DISCORD,
        created_at=base_time + timedelta(hours=12),
        trend_id=trend_id,
        metadata_={"guild_id": "123456"}
    )
    db_session.add_all([sig_reddit, sig_hn, sig_discord])
    await db_session.commit()
    
    # Build graph
    graph_data = build_propagation_graph([sig_reddit, sig_hn, sig_discord])
    
    assert "nodes" in graph_data
    assert "edges" in graph_data
    
    # Nodes should match communities
    node_ids = [n["id"] for n in graph_data["nodes"]]
    assert "r/machinelearning" in node_ids
    assert "HackerNews" in node_ids
    assert "Discord-123456" in node_ids
    
    # Edge directions should follow time order: reddit -> HN -> discord
    edges = graph_data["edges"]
    assert len(edges) >= 2
    
    # Save graph to database
    await save_propagation_graph(str(trend_id), graph_data, db_session)
    
    # Verify persisted record
    stmt = select(Propagation).where(Propagation.trend_id == trend_id)
    res = await db_session.execute(stmt)
    record = res.scalar_one_or_none()
    assert record is not None
    assert record.spread_path == graph_data
