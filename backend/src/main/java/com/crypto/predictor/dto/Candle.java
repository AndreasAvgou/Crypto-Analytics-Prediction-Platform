package com.crypto.predictor.dto;

// time: έναρξη του κεριού σε δευτερόλεπτα UTC
public record Candle(long time, double open, double high, double low, double close, double volume) {
}
