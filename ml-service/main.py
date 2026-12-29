import numpy as np
from fastapi import FastAPI, HTTPException

import volatility
from inference import perform_inference
from schemas import (PastForecast, PastVolatilityRequest, PredictionRequest, PredictionResponse, VolatilityRequest,
                     VolatilityResponse)

app = FastAPI(title="Enterprise Crypto ML Service")


@app.post("/predict", response_model=PredictionResponse)
def predict(request: PredictionRequest):
    try:
        price, metrics = perform_inference(request.symbol, request.algorithm, request.prices)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    return PredictionResponse(
        symbol=request.symbol, algorithm=request.algorithm, predicted_price=price, metrics=metrics)


def to_array(candles) -> np.ndarray:
    return np.array([(c.time, c.open, c.high, c.low, c.close, c.quoteVolume) for c in candles]).reshape(-1, 6)


@app.post("/volatility", response_model=VolatilityResponse)
def predict_volatility(request: VolatilityRequest):
    try:
        return volatility.forecast(request.symbol, to_array(request.candles), to_array(request.btc))
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@app.post("/volatility/history", response_model=list[PastForecast])
def past_volatility(request: PastVolatilityRequest):
    try:
        return volatility.past_forecasts(to_array(request.candles), to_array(request.btc), request.days)
    except (FileNotFoundError, KeyError):
        raise HTTPException(status_code=404, detail="volatility.json: χρειάζεται εκπαίδευση")
