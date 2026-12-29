package com.crypto.predictor.dto;

// time: έναρξη του κεριού σε δευτερόλεπτα UTC. volume: σε νομίσματα, quoteVolume: σε δολάρια (USDT)
public record Candle(long time, double open, double high, double low, double close, double volume,
                     double quoteVolume) {
}
