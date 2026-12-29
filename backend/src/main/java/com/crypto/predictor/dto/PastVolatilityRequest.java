package com.crypto.predictor.dto;

import java.util.List;

public record PastVolatilityRequest(String symbol, List<Candle> candles, List<Candle> btc, int days) {
}
