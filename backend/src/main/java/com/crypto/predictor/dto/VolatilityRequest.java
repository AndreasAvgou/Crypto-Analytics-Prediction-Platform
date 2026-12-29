package com.crypto.predictor.dto;

import java.util.List;

public record VolatilityRequest(String symbol, List<Candle> candles, List<Candle> btc) {
}
