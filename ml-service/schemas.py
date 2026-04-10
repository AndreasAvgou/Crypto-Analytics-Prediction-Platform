from pydantic import BaseModel
from typing import List, Dict

class PredictionRequest(BaseModel):
    symbol: str
    algorithm: str # 'lstm', 'gru', 'rf'
    prices: List[float]

class PredictionResponse(BaseModel):
    symbol: str
    algorithm: str
    predicted_price: float
    metrics: Dict[str, float]