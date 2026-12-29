from typing import Annotated, Dict, List, Literal, Optional

from pydantic import BaseModel, Field

from preprocessing import WINDOW


Price = Annotated[float, Field(gt=0, allow_inf_nan=False)]


class PredictionRequest(BaseModel):
    symbol: str = Field(pattern=r"^[A-Z0-9]{1,20}$")  # μπαίνει σε όνομα αρχείου
    algorithm: Literal["lstm", "gru", "rf"]
    prices: List[Price] = Field(min_length=WINDOW)


class PredictionResponse(BaseModel):
    symbol: str
    algorithm: str
    predicted_price: float
    metrics: Dict[str, float]


class Candle(BaseModel):
    time: int  # έναρξη σε δευτερόλεπτα UTC
    open: Price
    high: Price
    low: Price
    close: Price
    quoteVolume: Annotated[float, Field(ge=0, allow_inf_nan=False)]


class VolatilityRequest(BaseModel):
    """Ωριαία κεριά που έχουν κλείσει, του νομίσματος και του Bitcoin, για τις ίδιες ώρες."""
    symbol: str
    candles: List[Candle]
    btc: List[Candle]


class PastVolatilityRequest(VolatilityRequest):
    days: int = Field(gt=0, le=180)


class PastForecast(BaseModel):
    time: int
    price: float
    low: float
    high: float
    reachedLow: float
    reachedHigh: float
    inside: bool


class VolatilityResponse(BaseModel):
    symbol: str
    price: float
    low: float
    high: float
    start: int
    end: int
    level: Optional[float]
    coverage: Optional[float]
    metrics: Dict[str, float]
