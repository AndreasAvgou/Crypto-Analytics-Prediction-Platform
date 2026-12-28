from fastapi import FastAPI, HTTPException
from inference import perform_inference
from schemas import PredictionRequest, PredictionResponse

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
