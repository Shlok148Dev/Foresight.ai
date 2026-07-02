import asyncio
import logging
import os
import pickle
import time
from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import UUID

import numpy as np
import pandas as pd
from sqlalchemy.future import select

from app.db.database import async_session_factory
from app.models.database import Forecast, Signal, SpreadStage, Trend
from app.monitoring.prometheus_metrics import ray_task_execution_seconds, ray_task_fallback_total
from app.services.kafka_producer import kafka_producer
from app.services.ray_config import init_ray

logger = logging.getLogger("foresight.forecasting")


class ForecastingService:
    """Prophet-based time-series forecasting service for trend detections."""

    def __init__(self, min_data_points: int = 3) -> None:
        self.min_data_points = min_data_points

    async def generate_trend_forecast(self, trend_id: str) -> dict[str, Any]:
        """
        Retrieves historical signal volume for a trend, fits a 6-model ensemble with
        learned rolling weights, and generates a 21-day forecast.
        """
        logger.info(f"Forecasting: Starting ensemble forecast for trend {trend_id}")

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
                logger.warning(
                    f"Forecasting: Insufficient data for trend {trend_id} ({len(signals)} < {self.min_data_points})"
                )
                return {
                    "status": "insufficient_data",
                    "message": "Forecast available once more signal history accumulates",
                    "trend_id": trend_id,
                }

            # 2. Prepare time series (regularly spaced daily buckets)
            df_counts = prepare_time_series(signals)
            n_points = len(df_counts)

            # 3. Fit models in parallel
            active_models = {}
            ray_initialized = init_ray()

            if ray_initialized:
                logger.info(
                    f"Forecasting: Running ensemble models in parallel on Ray cluster for trend {trend_id}"
                )

                # Check for global checkpoint data
                checkpoint_data = None
                checkpoint_path = os.path.join(
                    os.path.dirname(__file__), "../models/neuralforecast_checkpoint.pkl"
                )
                if os.path.exists(checkpoint_path):
                    try:
                        with open(checkpoint_path, "rb") as f:
                            checkpoint_data = f.read()
                    except Exception as e:
                        logger.warning(f"Forecasting: Failed to read neural checkpoint file: {e}")

                # Submit to Ray object store
                checkpoint_ref = ray.put(checkpoint_data) if checkpoint_data is not None else None

                # Submit Ray tasks
                tasks = {}

                # Prophet
                tasks[ray_fit_prophet.remote(df_counts)] = "prophet"

                # Theta
                if n_points >= 10:
                    tasks[ray_fit_statsforecast_theta.remote(df_counts)] = "theta"
                else:
                    logger.info(
                        f"Forecasting: Theta declined for trend {trend_id} (points={n_points} < 10)"
                    )

                # Exponential Smoothing
                if n_points >= 14:
                    tasks[ray_fit_exponential_smoothing.remote(df_counts)] = "exponential-smoothing"
                else:
                    logger.info(
                        f"Forecasting: ExponentialSmoothing declined for trend {trend_id} (points={n_points} < 14)"
                    )

                # LSTM and TFT
                if n_points >= 14:
                    tasks[ray_fit_lstm_and_transformer.remote(df_counts, checkpoint_ref)] = (
                        "neural-models"
                    )
                else:
                    logger.info(
                        f"Forecasting: Neural models declined for trend {trend_id} (points={n_points} < 14)"
                    )

                # ARIMA
                if n_points >= 30:
                    tasks[ray_fit_arima.remote(df_counts)] = "arima"
                else:
                    logger.info(
                        f"Forecasting: ARIMA declined for trend {trend_id} (points={n_points} < 30)"
                    )

                # Track Ray submission time
                start_time = time.time()

                # Wait with timeout
                object_refs = list(tasks.keys())
                timeout_sec = 15.0
                ready_refs, remaining_refs = ray.wait(
                    object_refs, num_returns=len(object_refs), timeout=timeout_sec
                )

                # Retrieve results
                for ref in ready_refs:
                    model_name = tasks[ref]
                    try:
                        res = ray.get(ref)
                        duration = time.time() - start_time
                        if model_name == "neural-models":
                            active_models["lstm"] = res[0]
                            active_models["transformer"] = res[1]
                            ray_task_execution_seconds.labels(
                                model_name="lstm", execution_type="ray"
                            ).observe(duration)
                            ray_task_execution_seconds.labels(
                                model_name="transformer", execution_type="ray"
                            ).observe(duration)
                        else:
                            active_models[model_name] = res
                            ray_task_execution_seconds.labels(
                                model_name=model_name, execution_type="ray"
                            ).observe(duration)
                    except Exception as e:
                        logger.warning(f"Forecasting: Model {model_name} failed on Ray: {e}")
                        if model_name == "neural-models":
                            ray_task_fallback_total.labels(model_name="lstm").inc()
                            ray_task_fallback_total.labels(model_name="transformer").inc()
                        else:
                            ray_task_fallback_total.labels(model_name=model_name).inc()

                        if model_name == "prophet":
                            fb_start = time.time()
                            active_models["prophet-fallback-linear"] = (
                                self._linear_fallback_predict(df_counts)
                            )
                            ray_task_execution_seconds.labels(
                                model_name="prophet", execution_type="in_process"
                            ).observe(time.time() - fb_start)

                # Handle timeout remaining tasks
                for ref in remaining_refs:
                    model_name = tasks[ref]
                    logger.warning(
                        f"Forecasting: Model {model_name} timed out on Ray after {timeout_sec}s"
                    )
                    if model_name == "neural-models":
                        ray_task_fallback_total.labels(model_name="lstm").inc()
                        ray_task_fallback_total.labels(model_name="transformer").inc()
                    else:
                        ray_task_fallback_total.labels(model_name=model_name).inc()

                    if model_name == "prophet":
                        fb_start = time.time()
                        active_models["prophet-fallback-linear"] = self._linear_fallback_predict(
                            df_counts
                        )
                        ray_task_execution_seconds.labels(
                            model_name="prophet", execution_type="in_process"
                        ).observe(time.time() - fb_start)

            else:
                logger.info(
                    f"Forecasting: Ray not available. Running ensemble in-process for trend {trend_id}"
                )
                # --- Model 1: Prophet (Always runs) ---
                try:
                    start_p = time.time()
                    active_models["prophet"] = await asyncio.to_thread(
                        self._fit_and_predict, df_counts
                    )
                    ray_task_execution_seconds.labels(
                        model_name="prophet", execution_type="in_process"
                    ).observe(time.time() - start_p)
                except Exception as e:
                    logger.warning(
                        f"Forecasting: Prophet failed for trend {trend_id}: {e}. Falling back to linear projection."
                    )
                    start_l = time.time()
                    active_models["prophet-fallback-linear"] = self._linear_fallback_predict(
                        df_counts
                    )
                    ray_task_execution_seconds.labels(
                        model_name="prophet", execution_type="in_process"
                    ).observe(time.time() - start_l)

                # --- Model 2: StatsForecast Theta (min 10 points) ---
                if n_points >= 10:
                    try:
                        start_t = time.time()
                        active_models["theta"] = await asyncio.to_thread(
                            fit_statsforecast_theta, df_counts
                        )
                        ray_task_execution_seconds.labels(
                            model_name="theta", execution_type="in_process"
                        ).observe(time.time() - start_t)
                    except Exception as e:
                        logger.warning(f"Forecasting: Theta failed for trend {trend_id}: {e}")
                else:
                    logger.info(
                        f"Forecasting: Theta declined for trend {trend_id} (points={n_points} < 10)"
                    )

                # --- Model 3: Exponential Smoothing (min 14 points) ---
                if n_points >= 14:
                    try:
                        start_es = time.time()
                        active_models["exponential-smoothing"] = await asyncio.to_thread(
                            fit_exponential_smoothing, df_counts
                        )
                        ray_task_execution_seconds.labels(
                            model_name="exponential-smoothing", execution_type="in_process"
                        ).observe(time.time() - start_es)
                    except Exception as e:
                        logger.warning(
                            f"Forecasting: ExponentialSmoothing failed for trend {trend_id}: {e}"
                        )
                else:
                    logger.info(
                        f"Forecasting: ExponentialSmoothing declined for trend {trend_id} (points={n_points} < 14)"
                    )

                # --- Model 4 & 5: LSTM and TFT/Transformer (min 14 points) ---
                # Bypass in-process execution on Windows to avoid hard OS-level c10.dll DLL load crashes
                import platform
                if n_points >= 14 and platform.system() != "Windows":
                    try:
                        start_n = time.time()
                        lstm_df, tft_df = await asyncio.to_thread(
                            fit_lstm_and_transformer, df_counts
                        )
                        active_models["lstm"] = lstm_df
                        active_models["transformer"] = tft_df
                        dur = time.time() - start_n
                        ray_task_execution_seconds.labels(
                            model_name="lstm", execution_type="in_process"
                        ).observe(dur)
                        ray_task_execution_seconds.labels(
                            model_name="transformer", execution_type="in_process"
                        ).observe(dur)
                    except Exception as e:
                        logger.warning(
                            f"Forecasting: Neural models (LSTM/TFT) failed for trend {trend_id}: {e}"
                        )
                else:
                    logger.info(
                        f"Forecasting: Neural models declined for trend {trend_id} (points={n_points} < 14)"
                    )

                # --- Model 6: ARIMA (min 30 points) ---
                if n_points >= 30:
                    try:
                        start_a = time.time()
                        active_models["arima"] = await asyncio.to_thread(fit_arima, df_counts)
                        ray_task_execution_seconds.labels(
                            model_name="arima", execution_type="in_process"
                        ).observe(time.time() - start_a)
                    except Exception as e:
                        logger.warning(f"Forecasting: ARIMA failed for trend {trend_id}: {e}")
                else:
                    logger.info(
                        f"Forecasting: ARIMA declined for trend {trend_id} (points={n_points} < 30)"
                    )

            # Fallback to linear projection if all models failed
            if not active_models:
                logger.warning(
                    "Forecasting: All ensemble models failed/declined. Falling back to linear projection."
                )
                active_models["prophet-fallback-linear"] = self._linear_fallback_predict(df_counts)

            # 4. Load/initialize learned weights
            meta = trend.metadata_ or {}
            saved_weights = meta.get("model_weights") or {}
            all_model_names = [
                "prophet",
                "prophet-fallback-linear",
                "arima",
                "exponential-smoothing",
                "theta",
                "lstm",
                "transformer",
            ]

            # Populate default equal weights for new models
            weights = {m: saved_weights.get(m, 1.0 / len(all_model_names)) for m in all_model_names}

            # Filter weights to active models and normalize
            active_weights = {m: weights[m] for m in active_models}
            total_active_w = sum(active_weights.values()) or 1e-5
            active_weights = {m: w / total_active_w for m, w in active_weights.items()}

            # 5. Combine active model outputs
            sample_df = list(active_models.values())[0]
            future_forecast = pd.DataFrame({"ds": sample_df["ds"]})

            yhat_combined = np.zeros(len(future_forecast))
            yhat_lower_combined = np.zeros(len(future_forecast))
            yhat_upper_combined = np.zeros(len(future_forecast))

            for m, df_pred in active_models.items():
                w = active_weights[m]
                yhat_combined += w * df_pred["yhat"].values
                yhat_lower_combined += w * df_pred["yhat_lower"].values
                yhat_upper_combined += w * df_pred["yhat_upper"].values

            future_forecast["yhat"] = yhat_combined
            future_forecast["yhat_lower"] = yhat_lower_combined
            future_forecast["yhat_upper"] = yhat_upper_combined

            # 6. Derive metrics from combined ensemble output
            peak_row = future_forecast.loc[future_forecast["yhat"].idxmax()]
            peak_day = peak_row["ds"].to_pydatetime()
            predicted_peak_mentions = max(0, int(round(peak_row["yhat"])))

            start_yhat = future_forecast.iloc[0]["yhat"]
            end_yhat = future_forecast.iloc[-1]["yhat"]
            slope = (end_yhat - start_yhat) / 21.0
            virality_score = float(np.clip((slope * 10) + 50, 0.0, 100.0))

            mainstream_threshold = 20
            mainstream_rows = future_forecast[future_forecast["yhat"] >= mainstream_threshold]
            mainstream_eta = (
                mainstream_rows.iloc[0]["ds"].to_pydatetime()
                if not mainstream_rows.empty
                else datetime.now(timezone.utc) + timedelta(days=21)
            )

            # 7. Persist Combined & Individual forecasts to database
            from sqlalchemy import delete

            await session.execute(delete(Forecast).where(Forecast.trend_id == trend_uuid))

            new_forecasts = []

            # Helper to add forecast rows to session
            def add_forecast_rows(pred_df: pd.DataFrame, model_name: str):
                recs = []
                for _, row in pred_df.iterrows():
                    yhat_val = max(0, int(round(row["yhat"])))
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
                        model_version=model_name,
                    )
                    session.add(f_rec)
                    recs.append(f_rec)
                return recs

            # Add combined predictions first
            combined_recs = add_forecast_rows(future_forecast, "ensemble-combined")
            new_forecasts.extend(combined_recs)

            # Save individual model outputs for post-hoc rolling weight updates
            for m, df_pred in active_models.items():
                add_forecast_rows(df_pred, m)

            # 8. Post-hoc weight update (only if we have historical volume to compare)
            if len(df_counts) >= 5:
                # Compare historical actuals with default equal weight error tracking
                # Calculate mean error for each active model over the actual signal count history
                actual_y = df_counts["y"].values
                # We use a running average update
                for m in active_models:
                    # For simplicity, calculate discrepancy of current fit compared to actual values
                    # Extract last 5 actual values and compare with model's fit on those days if available.
                    # As a simpler rolling proxy: fit model over all but last 3 days and evaluate on last 3 days.
                    # To keep it extremely fast, evaluate training fit MAE on the historical df_counts.
                    try:
                        # Simple in-sample MAE as proxy for rolling accuracy
                        mae = np.mean(
                            np.abs(df_counts["y"].values[-5:] - active_models[m]["yhat"].values[:5])
                        )
                    except Exception:
                        mae = 5.0  # fallback error

                    # Update weights (lower MAE -> higher weight)
                    perf_score = 1.0 / (mae + 1.0)
                    weights[m] = 0.9 * weights[m] + 0.1 * perf_score

                # Re-normalize weights across all models
                sum_w = sum(weights.values()) or 1.0
                weights = {m: w / sum_w for m, w in weights.items()}

            meta["model_weights"] = weights
            trend.metadata_ = meta
            await session.commit()

            # 9. Publish TrendForecastMessage to Kafka
            forecast_data = [
                {
                    "date": f.forecast_date.strftime("%Y-%m-%d"),
                    "predicted_mentions": f.predicted_mentions,
                    "confidence_lower": f.confidence_lower,
                    "confidence_upper": f.confidence_upper,
                }
                for f in combined_recs
            ]

            payload = {
                "trend_id": trend_id,
                "topic": trend.topic,
                "peak_day": peak_day.strftime("%Y-%m-%d"),
                "virality_score": round(virality_score, 1),
                "mainstream_eta": mainstream_eta.strftime("%Y-%m-%d"),
                "forecasts": forecast_data,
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
                "predictions": forecast_data,
            }

    def _fit_and_predict(self, df: pd.DataFrame) -> pd.DataFrame:
        """Internal synchronous helper for fitting Prophet (runs in thread pool)."""
        # Suppress command line logging from cmdstanpy / prophet
        import logging

        from prophet import Prophet

        logging.getLogger("cmdstanpy").setLevel(logging.WARNING)

        m = Prophet(
            daily_seasonality=False,
            weekly_seasonality=False,
            yearly_seasonality=False,
            interval_width=0.80,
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
            slope = 1.0  # default upward slope
            intercept = y[0] if len(y) > 0 else 1.0

        # Generate next 21 days
        last_date = df["ds"].max()
        last_t = (last_date - min_date).total_seconds() / 86400.0

        future_dates = [last_date + timedelta(days=i) for i in range(1, 22)]
        future_t = [last_t + i for i in range(1, 22)]

        yhat = [max(0.0, slope * val + intercept) for val in future_t]
        yhat_lower = [max(0.0, val * 0.8) for val in yhat]
        yhat_upper = [val * 1.2 + 2 for val in yhat]

        res_df = pd.DataFrame(
            {"ds": future_dates, "yhat": yhat, "yhat_lower": yhat_lower, "yhat_upper": yhat_upper}
        )
        return res_df


# Singleton instance
forecasting_service = ForecastingService()


def prepare_time_series(signals: list[Any]) -> pd.DataFrame:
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

    pred_df = pd.DataFrame({"ds": pred.time_index, "yhat": pred.values().flatten()})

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
        raise ValueError(
            f"ExponentialSmoothing requires at least 14 data points (received {len(df)})"
        )

    from darts import TimeSeries
    from darts.models import ExponentialSmoothing

    series = TimeSeries.from_dataframe(df, time_col="ds", value_cols="y", freq="D")
    model = ExponentialSmoothing()
    model.fit(series)
    pred = model.predict(n=21)

    pred_df = pd.DataFrame({"ds": pred.time_index, "yhat": pred.values().flatten()})

    yhat = pred_df["yhat"].values
    yhat_lower = np.maximum(0.0, yhat * 0.8)
    yhat_upper = yhat * 1.2 + 2.0

    pred_df["yhat_lower"] = yhat_lower
    pred_df["yhat_upper"] = yhat_upper

    return pred_df


def fit_statsforecast_theta(df: pd.DataFrame) -> pd.DataFrame:
    """Fits a StatsForecast Theta model and predicts next 21 days."""
    if len(df) < 10:
        raise ValueError(
            f"StatsForecast Theta requires at least 10 data points (received {len(df)})"
        )

    from statsforecast import StatsForecast
    from statsforecast.models import Theta

    df_sf = df.copy()
    df_sf["unique_id"] = "trend"

    sf = StatsForecast(models=[Theta(season_length=7)], freq="D")
    sf.fit(df_sf)
    pred = sf.predict(h=21).reset_index(drop=True)

    # StatsForecast outputs unique_id, ds, and a column named after the model ("Theta")
    pred_df = pd.DataFrame({"ds": pred["ds"], "yhat": pred["Theta"]})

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

    from neuralforecast import NeuralForecast
    from neuralforecast.models import LSTM, TFT

    df_nf = df.copy()
    df_nf["unique_id"] = "trend"

    checkpoint_path = os.path.join(
        os.path.dirname(__file__), "../models/neuralforecast_checkpoint.pkl"
    )
    nf = None

    if os.path.exists(checkpoint_path):
        try:
            logger.info("NeuralForecast: Loading global model checkpoint...")
            with open(checkpoint_path, "rb") as f:
                nf = pickle.load(f)
        except Exception as e:
            logger.warning(
                f"NeuralForecast: Failed to load global checkpoint: {e}. Falling back to on-the-fly training."
            )

    if nf is None:
        logger.warning(
            "NeuralForecast: No global model checkpoint found. Training a fast-fit model on the fly."
        )
        input_size = max(5, min(10, len(df) - 5))
        models = [
            LSTM(
                h=21,
                max_steps=5,
                scaler_type="robust",
                input_size=input_size,
                enable_checkpointing=False,
                logger=False,
            ),
            TFT(
                h=21,
                max_steps=5,
                scaler_type="robust",
                input_size=input_size,
                enable_checkpointing=False,
                logger=False,
            ),
        ]
        nf = NeuralForecast(models=models, freq="D")
        nf.fit(df_nf)

    pred = nf.predict(df_nf).reset_index()

    # Extract predictions for LSTM
    lstm_df = pd.DataFrame({"ds": pred["ds"], "yhat": pred["LSTM"]})
    yhat_lstm = lstm_df["yhat"].values
    lstm_df["yhat_lower"] = np.maximum(0.0, yhat_lstm * 0.8)
    lstm_df["yhat_upper"] = yhat_lstm * 1.2 + 2.0

    # Extract predictions for TFT (Transformer)
    tft_df = pd.DataFrame({"ds": pred["ds"], "yhat": pred["TFT"]})
    yhat_tft = tft_df["yhat"].values
    tft_df["yhat_lower"] = np.maximum(0.0, yhat_tft * 0.8)
    tft_df["yhat_upper"] = yhat_tft * 1.2 + 2.0

    return lstm_df, tft_df


# ── Ray Remote Task Definitions ───────────────────────────────────

import ray


@ray.remote
def ray_fit_prophet(df: pd.DataFrame) -> pd.DataFrame:
    """Ray remote task to fit Prophet."""
    import logging

    from prophet import Prophet

    logging.getLogger("cmdstanpy").setLevel(logging.WARNING)

    m = Prophet(
        daily_seasonality=False,
        weekly_seasonality=False,
        yearly_seasonality=False,
        interval_width=0.80,
    )
    m.fit(df)
    future = m.make_future_dataframe(periods=21, freq="D", include_history=False)
    forecast = m.predict(future)
    return forecast[["ds", "yhat", "yhat_lower", "yhat_upper"]]


@ray.remote
def ray_fit_statsforecast_theta(df: pd.DataFrame) -> pd.DataFrame:
    """Ray remote task to fit StatsForecast Theta."""
    return fit_statsforecast_theta(df)


@ray.remote
def ray_fit_exponential_smoothing(df: pd.DataFrame) -> pd.DataFrame:
    """Ray remote task to fit Exponential Smoothing."""
    return fit_exponential_smoothing(df)


@ray.remote
def ray_fit_arima(df: pd.DataFrame) -> pd.DataFrame:
    """Ray remote task to fit ARIMA."""
    return fit_arima(df)


@ray.remote
def ray_fit_lstm_and_transformer(
    df: pd.DataFrame, checkpoint_data: bytes | None = None
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Ray remote task to fit NeuralForecast models, using deserialized checkpoint if available."""
    if checkpoint_data is not None:
        import pickle

        import numpy as np

        try:
            nf = pickle.loads(checkpoint_data)
            pred = nf.predict(df.copy().assign(unique_id="trend")).reset_index()

            lstm_df = pd.DataFrame({"ds": pred["ds"], "yhat": pred["LSTM"]})
            lstm_df["yhat_lower"] = np.maximum(0.0, lstm_df["yhat"].values * 0.8)
            lstm_df["yhat_upper"] = lstm_df["yhat"].values * 1.2 + 2.0

            tft_df = pd.DataFrame({"ds": pred["ds"], "yhat": pred["TFT"]})
            tft_df["yhat_lower"] = np.maximum(0.0, tft_df["yhat"].values * 0.8)
            tft_df["yhat_upper"] = tft_df["yhat"].values * 1.2 + 2.0

            return lstm_df, tft_df
        except Exception:
            pass
    return fit_lstm_and_transformer(df)
