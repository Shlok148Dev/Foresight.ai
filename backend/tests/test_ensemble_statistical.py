from datetime import datetime, timedelta, timezone
from uuid import uuid4

import numpy as np
import pandas as pd
import pytest

from app.models.database import PlatformType, Signal
from app.services.forecasting import (
    fit_arima,
    fit_exponential_smoothing,
    fit_statsforecast_theta,
    prepare_time_series,
)


def test_prepare_time_series():
    base_time = datetime(2026, 6, 1, tzinfo=timezone.utc)
    # 3 signals on Day 1, none on Day 2, 2 signals on Day 3
    signals = [
        Signal(id=uuid4(), text="S1", platform=PlatformType.REDDIT, created_at=base_time),
        Signal(id=uuid4(), text="S2", platform=PlatformType.REDDIT, created_at=base_time),
        Signal(id=uuid4(), text="S3", platform=PlatformType.REDDIT, created_at=base_time),
        Signal(
            id=uuid4(),
            text="S4",
            platform=PlatformType.REDDIT,
            created_at=base_time + timedelta(days=2),
        ),
        Signal(
            id=uuid4(),
            text="S5",
            platform=PlatformType.REDDIT,
            created_at=base_time + timedelta(days=2),
        ),
    ]

    df = prepare_time_series(signals)
    assert len(df) == 3
    # ds column should be datetimes
    assert pd.api.types.is_datetime64_any_dtype(df["ds"])
    # Row 0: 3, Row 1: 0, Row 2: 2
    assert df.loc[0, "y"] == 3
    assert df.loc[1, "y"] == 0
    assert df.loc[2, "y"] == 2


def test_statistical_models_fit_and_predict():
    # Make a synthetic series with 35 days of data to satisfy ARIMA min threshold
    dates = pd.date_range(start="2026-06-01", periods=35, freq="D")
    y = np.linspace(10, 50, 35) + np.random.normal(0, 1.0, 35)
    df = pd.DataFrame({"ds": dates, "y": y})

    # ARIMA
    arima_res = fit_arima(df)
    assert len(arima_res) == 21
    for col in ["ds", "yhat", "yhat_lower", "yhat_upper"]:
        assert col in arima_res.columns
    # Predictions should be positive
    assert (arima_res["yhat"] >= 0).all()

    # ExponentialSmoothing
    es_res = fit_exponential_smoothing(df)
    assert len(es_res) == 21
    for col in ["ds", "yhat", "yhat_lower", "yhat_upper"]:
        assert col in es_res.columns
    assert (es_res["yhat"] >= 0).all()

    # StatsForecast Theta
    theta_res = fit_statsforecast_theta(df)
    assert len(theta_res) == 21
    for col in ["ds", "yhat", "yhat_lower", "yhat_upper"]:
        assert col in theta_res.columns
    assert (theta_res["yhat"] >= 0).all()


def test_statistical_models_under_threshold():
    # Only 5 days of data
    dates = pd.date_range(start="2026-06-01", periods=5, freq="D")
    df = pd.DataFrame({"ds": dates, "y": [1.0, 2.0, 3.0, 4.0, 5.0]})

    # ARIMA should decline (needs 30)
    with pytest.raises(ValueError, match="ARIMA requires at least 30 data points"):
        fit_arima(df)

    # ES should decline (needs 14)
    with pytest.raises(ValueError, match="ExponentialSmoothing requires at least 14 data points"):
        fit_exponential_smoothing(df)

    # Theta should decline (needs 10)
    with pytest.raises(ValueError, match="StatsForecast Theta requires at least 10 data points"):
        fit_statsforecast_theta(df)
