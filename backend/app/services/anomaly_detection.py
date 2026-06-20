import logging
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional
from uuid import UUID
from datetime import datetime, timezone
from sqlalchemy.future import select

from app.db.database import async_session_factory
from app.models.database import Signal, Trend, Anomaly
from app.services.kafka_producer import kafka_producer
from app.api.websocket import manager

logger = logging.getLogger("foresight.anomaly_detection")

def extract_time_series_features(y: np.ndarray) -> np.ndarray:
    """
    Constructs a feature matrix [velocity, acceleration, deviation] for each point
    in a time series y.
    """
    n = len(y)
    features = []
    # Pad or start from day 3 to calculate diff and acceleration
    for i in range(n):
        # Default features for early points
        vel = y[i] - y[i-1] if i > 0 else 0.0
        prev_vel = y[i-1] - y[i-2] if i > 1 else 0.0
        accel = vel - prev_vel
        
        baseline = np.mean(y[:i]) if i > 0 else y[0]
        dev = y[i] - baseline
        
        features.append([vel, accel, dev])
        
    return np.array(features)

async def detect_anomalies_for_trend(trend_id: str, session=None) -> Optional[Anomaly]:
    """
    Runs PyOD anomaly detection ensemble (IsolationForest, KNN, LOF) over the
    trend's daily signal count time series.
    """
    logger.info(f"Anomaly Detection: Analyzing trend {trend_id}")
    
    # Resolve session
    local_session = False
    if session is None:
        session = async_session_factory()
        local_session = True
        
    try:
        trend_uuid = UUID(trend_id)
        trend_result = await session.execute(select(Trend).where(Trend.id == trend_uuid))
        trend = trend_result.scalar_one_or_none()
        if not trend:
            logger.warning(f"Anomaly Detection: Trend {trend_id} not found")
            return None

        # Fetch signals
        signal_result = await session.execute(
            select(Signal)
            .where(Signal.trend_id == trend_uuid)
            .order_by(Signal.created_at.asc())
        )
        signals = signal_result.scalars().all()
        
        # Need at least 5 signals to form a daily history series for PyOD
        if len(signals) < 5:
            logger.info(f"Anomaly Detection: Insufficient signals ({len(signals)} < 5) for trend {trend_id}")
            return None

        # Group into daily buckets
        dates = [s.created_at.date() for s in signals if s.created_at]
        df_counts = pd.Series(dates).value_counts().sort_index()
        y = df_counts.values.astype(float)
        
        if len(y) < 5:
            logger.info(f"Anomaly Detection: History too short ({len(y)} days < 5) for trend {trend_id}")
            return None

        # Extract features: velocity, acceleration, deviation
        X = extract_time_series_features(y)
        
        # Latest day features (which we want to test)
        x_latest = X[-1].reshape(1, -1)
        
        # Fit PyOD models
        from pyod.models.iforest import IForest
        from pyod.models.knn import KNN
        from pyod.models.lof import LOF
        
        # contamination = 0.15
        clf_if = IForest(contamination=0.15, random_state=42)
        clf_knn = KNN(contamination=0.15)
        # Using fewer neighbors if history is very short
        n_neighbors = min(5, len(y) - 1)
        clf_lof = LOF(contamination=0.15, n_neighbors=n_neighbors)
        
        votes = []
        scores = {}
        
        # Fit and predict for each model
        # 1. Isolation Forest
        try:
            clf_if.fit(X)
            pred_if = int(clf_if.predict(x_latest)[0])
            score_if = float(clf_if.decision_function(x_latest)[0])
            votes.append(pred_if)
            scores["iforest"] = score_if
        except Exception as e:
            logger.warning(f"Anomaly Detection: IForest failed: {e}")
            votes.append(0)
            
        # 2. KNN
        try:
            clf_knn.fit(X)
            pred_knn = int(clf_knn.predict(x_latest)[0])
            score_knn = float(clf_knn.decision_function(x_latest)[0])
            votes.append(pred_knn)
            scores["knn"] = score_knn
        except Exception as e:
            logger.warning(f"Anomaly Detection: KNN failed: {e}")
            votes.append(0)

        # 3. LOF
        try:
            clf_lof.fit(X)
            pred_lof = int(clf_lof.predict(x_latest)[0])
            score_lof = float(clf_lof.decision_function(x_latest)[0])
            votes.append(pred_lof)
            scores["lof"] = score_lof
        except Exception as e:
            logger.warning(f"Anomaly Detection: LOF failed: {e}")
            votes.append(0)

        # Combined verdict: Majority vote
        is_anomaly = sum(votes) >= 2
        
        if is_anomaly:
            observed = y[-1]
            baseline = np.mean(y[:-1])
            velocity = observed - y[-2] if len(y) > 1 else 0.0
            
            # Classification logic
            if baseline < 3.0 and observed >= 5.0:
                atype = "sudden_emergence"
            elif velocity > 0:
                atype = "spike"
            elif velocity < 0:
                atype = "decline"
            else:
                atype = "plateau"
                
            magnitude = (observed - baseline) / (baseline + 1.0)
            confidence = sum(votes) / 3.0
            
            # Save anomaly to DB
            anomaly_rec = Anomaly(
                trend_id=trend_uuid,
                anomaly_type=atype,
                magnitude=round(float(magnitude), 3),
                confidence=round(float(confidence), 2),
                baseline_value=float(baseline),
                observed_value=float(observed),
                metadata_={
                    "model_votes": votes,
                    "model_scores": scores,
                    "features": X[-1].tolist()
                }
            )
            session.add(anomaly_rec)
            await session.commit()
            
            # WebSocket Alert & Kafka Publish
            payload = {
                "id": str(anomaly_rec.id),
                "trend_id": trend_id,
                "topic": trend.topic,
                "anomaly_type": atype,
                "observed_value": float(observed),
                "baseline_value": float(baseline),
                "magnitude": round(float(magnitude), 3),
                "confidence": round(float(confidence), 2),
                "detected_at": datetime.now(timezone.utc).isoformat()
            }
            
            # Kafka publish
            try:
                await kafka_producer.publish("anomalies", payload)
            except Exception as ke:
                logger.warning(f"Anomaly Detection: Failed to publish to anomalies topic: {ke}")
                
            # WS broadcast
            try:
                await manager.broadcast({
                    "type": "anomaly_alert",
                    "data": payload
                }, channel="trends")
            except Exception as wse:
                logger.warning(f"Anomaly Detection: WS broadcast failed: {wse}")
                
            logger.info(f"Anomaly Detection: Detected anomaly type='{atype}' for trend {trend.topic}")
            return anomaly_rec
        else:
            logger.info(f"Anomaly Detection: No anomaly detected for trend {trend.topic}")
            return None
            
    finally:
        if local_session:
            await session.close()
