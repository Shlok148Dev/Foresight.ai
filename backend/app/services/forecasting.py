import logging
import asyncio
import pandas as pd
import numpy as np
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List, Optional
from uuid import UUID
from sqlalchemy.future import select
from sqlalchemy import func

from app.db.database import async_session_factory
from app.models.database import Signal, Trend, Forecast, SpreadStage
from app.services.kafka_producer import kafka_producer

logger = logging.getLogger("foresight.forecasting")

class ForecastingService:
    """Prophet-based time-series forecasting service for trend detections."""
    
    def __init__(self, min_data_points: int = 3) -> None:
        self.min_data_points = min_data_points

    async def generate_trend_forecast(self, trend_id: str) -> Dict[str, Any]:
        """
        Retrieves historical signal volume for a trend, fits a Prophet model,
        and generates a 21-day forecast.
        """
        logger.info(f"Forecasting: Starting forecast for trend {trend_id}")
        
        async with async_session_factory() as session:
            # 1. Fetch trend and signals
            trend_uuid = UUID(trend_id)
            trend_result = await session.execute(select(Trend).where(Trend.id == trend_uuid))
            trend = trend_result.scalar_one_or_none()
            if not trend:
                return {"status": "error", "message": "Trend not found"}

            signal_result = await session.execute(
                select(Signal)
                .where(Signal.trend_id == trend_uuid)
                .order_by(Signal.created_at.asc())
            )
            signals = signal_result.scalars().all()

            if len(signals) < self.min_data_points:
                logger.warning(f"Forecasting: Insufficient data for trend {trend_id} ({len(signals)} < {self.min_data_points})")
                return {
                    "status": "insufficient_data",
                    "message": "Forecast available once more signal history accumulates",
                    "trend_id": trend_id
                }

            # 2. Prepare time series (daily buckets)
            dates = [s.created_at.date() for s in signals if s.created_at]
            df_counts = pd.Series(dates).value_counts().sort_index().reset_index()
            df_counts.columns = ["ds", "y"]
            df_counts["ds"] = pd.to_datetime(df_counts["ds"])

            # Prophet requires at least 2 rows to fit, check again after daily grouping
            if len(df_counts) < 2:
                # Add a dummy padding row from 1 day prior to allow fitting
                first_date = df_counts["ds"].min()
                pad_row = pd.DataFrame([{"ds": first_date - timedelta(days=1), "y": 0}])
                df_counts = pd.concat([pad_row, df_counts]).reset_index(drop=True)

            # 3. Fit Prophet model in a background thread to prevent event loop blocking
            try:
                forecast_df = await asyncio.to_thread(self._fit_and_predict, df_counts)
            except Exception as e:
                logger.warning(f"Forecasting: Prophet fitting failed: {e}. Falling back to simple linear projection.")
                try:
                    forecast_df = self._linear_fallback_predict(df_counts)
                except Exception as fe:
                    logger.error(f"Forecasting: Linear fallback also failed: {fe}", exc_info=True)
                    return {"status": "error", "message": f"Model fitting failed: {str(e)}"}

            # Filter only future predictions (next 21 days)
            last_hist_date = df_counts["ds"].max()
            future_forecast = forecast_df[forecast_df["ds"] > last_hist_date].copy()
            if future_forecast.empty:
                # If include_history was False in Prophet, future_forecast is already only future dates
                future_forecast = forecast_df.copy()

            if future_forecast.empty:
                return {"status": "error", "message": "No future dates generated"}

            # 4. Derive metrics (peak day, virality score, mainstream ETA)
            peak_row = future_forecast.loc[future_forecast["yhat"].idxmax()]
            peak_day = peak_row["ds"].to_pydatetime()
            predicted_peak_mentions = max(0, int(round(peak_row["yhat"])))

            # Virality score based on slope
            start_yhat = future_forecast.iloc[0]["yhat"]
            end_yhat = future_forecast.iloc[-1]["yhat"]
            slope = (end_yhat - start_yhat) / 21.0
            virality_score = float(np.clip((slope * 10) + 50, 0.0, 100.0))

            # Mainstream ETA: when mentions cross 20 per day
            mainstream_threshold = 20
            mainstream_rows = future_forecast[future_forecast["yhat"] >= mainstream_threshold]
            mainstream_eta = (
                mainstream_rows.iloc[0]["ds"].to_pydatetime()
                if not mainstream_rows.empty
                else datetime.now(timezone.utc) + timedelta(days=21)
            )

            # 5. Persist Forecast records to the database
            # Clear old forecasts first
            from sqlalchemy import delete
            await session.execute(delete(Forecast).where(Forecast.trend_id == trend_uuid))
            
            new_forecasts = []
            for _, row in future_forecast.iterrows():
                yhat_val = max(0, int(round(row["yhat"])))
                
                # Classify predicted spread stage
                # velocity (mentions per day/24)
                velocity = yhat_val / 24.0
                if velocity < 0:
                    stage = SpreadStage.DECLINING
                elif yhat_val < 5:
                    stage = SpreadStage.EMBRYONIC
                elif yhat_val < 20:
                    stage = SpreadStage.EMERGING
                elif yhat_val < 100:
                    stage = SpreadStage.ACCELERATING
                else:
                    stage = SpreadStage.PEAKING

                f_rec = Forecast(
                    trend_id=trend_uuid,
                    forecast_date=row["ds"].to_pydatetime(),
                    predicted_mentions=yhat_val,
                    predicted_stage=stage,
                    predicted_velocity=round(velocity, 2),
                    confidence_lower=float(row["yhat_lower"]),
                    confidence_upper=float(row["yhat_upper"]),
                    model_version="prophet-v1"
                )
                session.add(f_rec)
                new_forecasts.append(f_rec)

            # Update trend metadata with derived metrics
            trend.metadata_ = {
                **(trend.metadata_ or {}),
                "predicted_peak_day": peak_day.isoformat(),
                "virality_score": round(virality_score, 1),
                "mainstream_eta": mainstream_eta.isoformat()
            }
            await session.commit()

            # 6. Publish TrendForecastMessage to Kafka
            forecast_data = [
                {
                    "date": f.forecast_date.strftime("%Y-%m-%d"),
                    "predicted_mentions": f.predicted_mentions,
                    "confidence_lower": f.confidence_lower,
                    "confidence_upper": f.confidence_upper
                }
                for f in new_forecasts
            ]
            
            payload = {
                "trend_id": trend_id,
                "topic": trend.topic,
                "peak_day": peak_day.strftime("%Y-%m-%d"),
                "virality_score": round(virality_score, 1),
                "mainstream_eta": mainstream_eta.strftime("%Y-%m-%d"),
                "forecasts": forecast_data
            }
            
            try:
                await kafka_producer.publish("trend-forecasts", payload)
            except Exception as ke:
                logger.warning(f"Forecasting: Failed to publish to trend-forecasts topic: {ke}")

            return {
                "status": "success",
                "trend_id": trend_id,
                "virality_score": round(virality_score, 1),
                "peak_day": peak_day.strftime("%Y-%m-%d"),
                "mainstream_eta": mainstream_eta.strftime("%Y-%m-%d"),
                "predictions": forecast_data
            }

    def _fit_and_predict(self, df: pd.DataFrame) -> pd.DataFrame:
        """Internal synchronous helper for fitting Prophet (runs in thread pool)."""
        from prophet import Prophet
        # Suppress command line logging from cmdstanpy / prophet
        import logging
        logging.getLogger('cmdstanpy').setLevel(logging.WARNING)
        
        m = Prophet(
            daily_seasonality=False,
            weekly_seasonality=False,
            yearly_seasonality=False,
            interval_width=0.80
        )
        m.fit(df)
        future = m.make_future_dataframe(periods=21, freq="D", include_history=False)
        forecast = m.predict(future)
        return forecast[["ds", "yhat", "yhat_lower", "yhat_upper"]]

    def _linear_fallback_predict(self, df: pd.DataFrame) -> pd.DataFrame:
        """Generates a simple linear projection fallback if Prophet fails to initialize."""
        df = df.copy()
        # Convert ds to numeric days offset
        min_date = df["ds"].min()
        df["t"] = (df["ds"] - min_date).dt.total_seconds() / 86400.0
        
        t = df["t"].values
        y = df["y"].values
        
        # Fit t -> y
        if len(t) > 1:
            slope, intercept = np.polyfit(t, y, 1)
        else:
            slope = 1.0 # default upward slope
            intercept = y[0] if len(y) > 0 else 1.0
            
        # Generate next 21 days
        last_date = df["ds"].max()
        last_t = (last_date - min_date).total_seconds() / 86400.0
        
        future_dates = [last_date + timedelta(days=i) for i in range(1, 22)]
        future_t = [last_t + i for i in range(1, 22)]
        
        yhat = [max(0.0, slope * val + intercept) for val in future_t]
        yhat_lower = [max(0.0, val * 0.8) for val in yhat]
        yhat_upper = [val * 1.2 + 2 for val in yhat]
        
        res_df = pd.DataFrame({
            "ds": future_dates,
            "yhat": yhat,
            "yhat_lower": yhat_lower,
            "yhat_upper": yhat_upper
        })
        return res_df

# Singleton instance
forecasting_service = ForecastingService()


def prepare_time_series(signals: List[Any]) -> pd.DataFrame:
    """
    Turns a list of signals into a regularly-spaced daily bucketed pandas DataFrame.
    Fills in missing dates with 0 to satisfy models that assume stationarity/continuity.
    """
    if not signals:
        return pd.DataFrame(columns=["ds", "y"])
    
    dates = [s.created_at.date() for s in signals if s.created_at]
    if not dates:
        return pd.DataFrame(columns=["ds", "y"])
        
    df_counts = pd.Series(dates).value_counts().sort_index().reset_index()
    df_counts.columns = ["ds", "y"]
    df_counts["ds"] = pd.to_datetime(df_counts["ds"])
    
    # Fill in date gaps to make it regularly spaced daily series
    min_date = df_counts["ds"].min()
    max_date = df_counts["ds"].max()
    all_dates = pd.date_range(start=min_date, end=max_date, freq="D")
    
    df_regular = pd.DataFrame({"ds": all_dates})
    df_regular = df_regular.merge(df_counts, on="ds", how="left").fillna(0)
    df_regular["y"] = df_regular["y"].astype(int)
    
    # Ensure at least 2 rows
    if len(df_regular) < 2:
        first_date = df_regular["ds"].min()
        pad_row = pd.DataFrame([{"ds": first_date - timedelta(days=1), "y": 0}])
        df_regular = pd.concat([pad_row, df_regular]).reset_index(drop=True)
        
    return df_regular


def fit_arima(df: pd.DataFrame) -> pd.DataFrame:
    """Fits a Darts ARIMA model and predicts next 21 days."""
    if len(df) < 30:
        raise ValueError(f"ARIMA requires at least 30 data points (received {len(df)})")
        
    from darts import TimeSeries
    from darts.models import ARIMA
    
    series = TimeSeries.from_dataframe(df, time_col="ds", value_cols="y", freq="D")
    model = ARIMA(p=1, d=1, q=1)
    model.fit(series)
    pred = model.predict(n=21)
    
    pred_df = pd.DataFrame({
        "ds": pred.time_index,
        "yhat": pred.values().flatten()
    })
    
    # Derive uncertainty bounds
    yhat = pred_df["yhat"].values
    yhat_lower = np.maximum(0.0, yhat * 0.8)
    yhat_upper = yhat * 1.2 + 2.0
    
    pred_df["yhat_lower"] = yhat_lower
    pred_df["yhat_upper"] = yhat_upper
    
    return pred_df


def fit_exponential_smoothing(df: pd.DataFrame) -> pd.DataFrame:
    """Fits a Darts ExponentialSmoothing model and predicts next 21 days."""
    if len(df) < 14:
        raise ValueError(f"ExponentialSmoothing requires at least 14 data points (received {len(df)})")
        
    from darts import TimeSeries
    from darts.models import ExponentialSmoothing
    
    series = TimeSeries.from_dataframe(df, time_col="ds", value_cols="y", freq="D")
    model = ExponentialSmoothing()
    model.fit(series)
    pred = model.predict(n=21)
    
    pred_df = pd.DataFrame({
        "ds": pred.time_index,
        "yhat": pred.values().flatten()
    })
    
    yhat = pred_df["yhat"].values
    yhat_lower = np.maximum(0.0, yhat * 0.8)
    yhat_upper = yhat * 1.2 + 2.0
    
    pred_df["yhat_lower"] = yhat_lower
    pred_df["yhat_upper"] = yhat_upper
    
    return pred_df



def fit_statsforecast_theta(df: pd.DataFrame) -> pd.DataFrame:
    """Fits a StatsForecast Theta model and predicts next 21 days."""
    if len(df) < 10:
        raise ValueError(f"StatsForecast Theta requires at least 10 data points (received {len(df)})")
        
    from statsforecast import StatsForecast
    from statsforecast.models import Theta
    
    df_sf = df.copy()
    df_sf["unique_id"] = "trend"
    
    sf = StatsForecast(models=[Theta(season_length=7)], freq="D")
    sf.fit(df_sf)
    pred = sf.predict(h=21).reset_index(drop=True)
    
    # StatsForecast outputs unique_id, ds, and a column named after the model ("Theta")
    pred_df = pd.DataFrame({
        "ds": pred["ds"],
        "yhat": pred["Theta"]
    })
    
    yhat = pred_df["yhat"].values
    yhat_lower = np.maximum(0.0, yhat * 0.8)
    yhat_upper = yhat * 1.2 + 2.0
    
    pred_df["yhat_lower"] = yhat_lower
    pred_df["yhat_upper"] = yhat_upper
    
    return pred_df


def fit_lstm_and_transformer(df: pd.DataFrame) -> tuple:
    """
    Fits NeuralForecast LSTM and TFT (Transformer) models and predicts the next 21 days.
    If a global checkpoint is available at app/models/neuralforecast_checkpoint.pkl, it loads it.
    Otherwise, it falls back to training a fast-fit model on the fly.
    """
    if len(df) < 14:
        raise ValueError(f"Neural models require at least 14 data points (received {len(df)})")
        
    import os
    import pickle
    from neuralforecast import NeuralForecast
    from neuralforecast.models import LSTM, TFT
    
    df_nf = df.copy()
    df_nf["unique_id"] = "trend"
    
    checkpoint_path = os.path.join(os.path.dirname(__file__), "../models/neuralforecast_checkpoint.pkl")
    nf = None
    
    if os.path.exists(checkpoint_path):
        try:
            logger.info("NeuralForecast: Loading global model checkpoint...")
            with open(checkpoint_path, "rb") as f:
                nf = pickle.load(f)
        except Exception as e:
            logger.warning(f"NeuralForecast: Failed to load global checkpoint: {e}. Falling back to on-the-fly training.")
            
    if nf is None:
        logger.warning("NeuralForecast: No global model checkpoint found. Training a fast-fit model on the fly.")
        input_size = max(5, min(10, len(df) - 5))
        models = [
            LSTM(h=21, max_steps=5, scaler_type='robust', input_size=input_size),
            TFT(h=21, max_steps=5, scaler_type='robust', input_size=input_size)
        ]
        nf = NeuralForecast(models=models, freq="D")
        nf.fit(df_nf)
        
    pred = nf.predict(df_nf).reset_index()
    
    # Extract predictions for LSTM
    lstm_df = pd.DataFrame({
        "ds": pred["ds"],
        "yhat": pred["LSTM"]
    })
    yhat_lstm = lstm_df["yhat"].values
    lstm_df["yhat_lower"] = np.maximum(0.0, yhat_lstm * 0.8)
    lstm_df["yhat_upper"] = yhat_lstm * 1.2 + 2.0
    
    # Extract predictions for TFT (Transformer)
    tft_df = pd.DataFrame({
        "ds": pred["ds"],
        "yhat": pred["TFT"]
    })
    yhat_tft = tft_df["yhat"].values
    tft_df["yhat_lower"] = np.maximum(0.0, yhat_tft * 0.8)
    tft_df["yhat_upper"] = yhat_tft * 1.2 + 2.0
    
    return lstm_df, tft_df


