package com.crypto.predictor.dto;

import java.util.List;

public record MlRequest(String symbol, String algorithm, List<Double> prices) {
}
