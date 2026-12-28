from typing import Annotated, Dict, List, Literal

from pydantic import BaseModel, Field

from preprocessing import WINDOW


class PredictionRequest(BaseModel):
    symbol: str = Field(pattern=r"^[A-Z0-9]{1,20}$")  # μπαίνει σε όνομα αρχείου
    algorithm: Literal["lstm", "gru", "rf"]
    prices: List[Annotated[float, Field(gt=0, allow_inf_nan=False)]] = Field(min_length=WINDOW)


class PredictionResponse(BaseModel):
    symbol: str
    algorithm: str
    predicted_price: float
    metrics: Dict[str, float]
