from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest

from app.models.database import PlatformType, Signal, Trend
from app.services.anomaly_detection import detect_anomalies_for_trend
from app.services.detection import hdbscan_cluster


def test_hdbscan_clustering():
    # Construct distinct density groups
    # Group 1: 5 identical/highly similar sparse vectors
    v1 = {"ai": 1.0, "agent": 0.8, "scale": 0.5}
    # Group 2: 5 highly similar sparse vectors on a different topic
    v2 = {"crypto": 1.0, "bitcoin": 0.9, "etf": 0.7}
    # Group 3: Outliers/noise
    v3 = {"cooking": 1.0, "recipe": 0.5}
    v4 = {"gardening": 1.0, "plants": 0.8}

    vectors = [v1] * 5 + [v2] * 5 + [v3, v4]

    labels = hdbscan_cluster(vectors, min_cluster_size=3)

    assert len(labels) == 12
    # Verify we got two distinct clusters and some noise/outliers (-1)
    unique_labels = set(labels)
    assert -1 in unique_labels
    assert len(unique_labels) >= 2  # Noise + at least one cluster, or two clusters


@pytest.mark.asyncio
async def test_pyod_anomaly_detection(db_session):
    trend_id = uuid4()
    trend = Trend(id=trend_id, topic="Anomaly Testing Trend", stage="accelerating", confidence=0.9)
    db_session.add(trend)
    await db_session.commit()

    # 1. Test steady unremarkable series flags no anomaly
    base_time = datetime.now(timezone.utc) - timedelta(days=10)
    signals = []
    # Seed 10 days of flat data: 2 signals per day
    for day in range(10):
        for _ in range(2):
            signals.append(
                Signal(
                    id=uuid4(),
                    text="Normal signals",
                    platform=PlatformType.REDDIT,
                    created_at=base_time + timedelta(days=day),
                    trend_id=trend_id,
                )
            )
    db_session.add_all(signals)
    await db_session.commit()

    anomaly_rec = await detect_anomalies_for_trend(str(trend_id), db_session)
    # Flat series should NOT flag any anomaly
    assert anomaly_rec is None

    # 2. Test sudden spike flags anomaly
    # Add a huge spike of 30 signals on day 11
    spike_time = base_time + timedelta(days=11)
    spike_signals = []
    for _ in range(30):
        spike_signals.append(
            Signal(
                id=uuid4(),
                text="SPIKE! Huge breakout event!",
                platform=PlatformType.REDDIT,
                created_at=spike_time,
                trend_id=trend_id,
            )
        )
    db_session.add_all(spike_signals)
    await db_session.commit()

    anomaly_rec = await detect_anomalies_for_trend(str(trend_id), db_session)
    assert anomaly_rec is not None
    assert anomaly_rec.anomaly_type in ["spike", "sudden_emergence"]
    assert anomaly_rec.observed_value == 30.0
    assert anomaly_rec.baseline_value == 2.0
    assert anomaly_rec.magnitude > 0.0
    assert 0.0 <= anomaly_rec.confidence <= 1.0
