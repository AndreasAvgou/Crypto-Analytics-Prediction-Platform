package com.crypto.predictor.dto;

import java.util.List;
import java.util.Map;

public record MlRequest(String symbol, String algorithm, List<Double> prices) {
}

public record MlResponse(
        String symbol,
        String algorithm,
        Double predictedPrice,
        Map<String, Double> metrics) {
}