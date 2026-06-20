import pytest
import pandas as pd
import numpy as np
from datetime import datetime, timedelta

from app.services.forecasting import fit_lstm_and_transformer

def test_neural_models_fit_and_predict():
    # Synthetic dataset with 20 days of data
    dates = pd.date_range(start="2026-06-01", periods=20, freq="D")
    y = np.linspace(5, 25, 20) + np.random.normal(0, 0.5, 20)
    df = pd.DataFrame({"ds": dates, "y": y})
    
    # Generate predictions
    lstm_res, transformer_res = fit_lstm_and_transformer(df)
    
    # Verify LSTM output
    assert len(lstm_res) == 21
    for col in ["ds", "yhat", "yhat_lower", "yhat_upper"]:
        assert col in lstm_res.columns
    assert (lstm_res["yhat"] >= 0).all()
    
    # Verify Transformer output
    assert len(transformer_res) == 21
    for col in ["ds", "yhat", "yhat_lower", "yhat_upper"]:
        assert col in transformer_res.columns
    assert (transformer_res["yhat"] >= 0).all()

def test_neural_models_under_threshold():
    # Only 10 days of data
    dates = pd.date_range(start="2026-06-01", periods=10, freq="D")
    df = pd.DataFrame({"ds": dates, "y": np.linspace(1, 10, 10)})
    
    with pytest.raises(ValueError, match="Neural models require at least 14 data points"):
        fit_lstm_and_transformer(df)
