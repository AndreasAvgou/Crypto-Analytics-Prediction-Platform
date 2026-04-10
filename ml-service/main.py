from fastapi import FastAPI, HTTPException
from schemas import PredictionRequest, PredictionResponse
from inference import perform_inference

app = FastAPI(title="Enterprise Crypto ML Service")

@app.post("/predict", response_model=PredictionResponse)
async def predict(request: PredictionRequest):
    try:
        prediction = perform_inference(
            request.symbol, 
            request.algorithm, 
            request.prices
        )
        
        return PredictionResponse(
            symbol=request.symbol,
            algorithm=request.algorithm,
            predicted_price=prediction,
            metrics={"rmse": 0.02, "r2": 0.97} # Στατικές μετρικές από το training
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))