import pytest
import uuid
from datetime import datetime
from app.models.database import Detection, Anomaly, SpreadStage
from app.schemas.anomaly import AnomalyCreate
from app.crud.anomaly import create_anomaly, get_anomalies_for_trend

@pytest.mark.asyncio
async def db_session():
    pass # placeholder for fixture discovery references if any, but pytest uses fixtures from conftest

@pytest.mark.asyncio
async def test_create_and_get_anomaly_crud(db_session):
    # 1. Create a dummy detection first (foreign key requirement)
    detection = Detection(
        id=uuid.uuid4(),
        topic="AI Agents in Production",
        description="Monitoring the rise of AI agents",
        stage=SpreadStage.EMERGING,
        confidence=0.85,
        signal_count=10,
        velocity=2.5,
    )
    db_session.add(detection)
    await db_session.commit()

    # 2. Create anomaly
    anomaly_data = AnomalyCreate(
        trend_id=detection.id,
        anomaly_type="spike",
        magnitude=4.5,
        confidence=0.92,
        baseline_value=1.0,
        observed_value=5.5,
        metadata={"trigger": "viral_tweet"}
    )
    
    anomaly = await create_anomaly(db_session, anomaly_data)
    assert anomaly.id is not None
    assert anomaly.trend_id == detection.id
    assert anomaly.anomaly_type == "spike"
    assert anomaly.magnitude == 4.5
    assert anomaly.confidence == 0.92

    # 3. Retrieve anomalies for trend
    anomalies = await get_anomalies_for_trend(db_session, detection.id)
    assert len(anomalies) == 1
    assert anomalies[0].id == anomaly.id


@pytest.mark.asyncio
async def test_get_anomalies_api(client, db_session):
    # 1. Register and login to get auth token
    register_resp = await client.post("/api/v1/auth/register", json={
        "email": "anomaly_test@foresight.ai",
        "username": "anomaly_user",
        "password": "SecurePassword123!",
        "full_name": "Anomaly Tester"
    })
    assert register_resp.status_code == 201
    token = register_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Create a detection
    detection = Detection(
        id=uuid.uuid4(),
        topic="Fusion Energy Breakthrough",
        stage=SpreadStage.EMBRYONIC,
        confidence=0.9,
    )
    db_session.add(detection)
    await db_session.commit()

    # 3. Create anomalies associated with it
    anomaly_data_1 = AnomalyCreate(
        trend_id=detection.id,
        anomaly_type="spike",
        magnitude=10.0,
        confidence=0.99,
        baseline_value=2.0,
        observed_value=20.0,
    )
    anomaly_data_2 = AnomalyCreate(
        trend_id=detection.id,
        anomaly_type="plateau",
        magnitude=0.0,
        confidence=0.8,
    )
    await create_anomaly(db_session, anomaly_data_1)
    await create_anomaly(db_session, anomaly_data_2)

    # 4. Request via API
    resp = await client.get(f"/api/v1/detections/{detection.id}/anomalies", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 2
    
    # Assert type checks/filtering
    types = [item["anomaly_type"] for item in data]
    assert "spike" in types
    assert "plateau" in types

    # Test bad UUID formats
    resp_bad = await client.get("/api/v1/detections/invalid-uuid/anomalies", headers=headers)
    assert resp_bad.status_code == 400

    # Test non-existent detection UUID
    random_uuid = uuid.uuid4()
    resp_not_found = await client.get(f"/api/v1/detections/{random_uuid}/anomalies", headers=headers)
    assert resp_not_found.status_code == 404
