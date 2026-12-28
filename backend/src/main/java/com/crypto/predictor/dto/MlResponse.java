package com.crypto.predictor.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import java.util.Map;

public record MlResponse(
        String symbol,
        String algorithm,
        @JsonAlias("predicted_price") Double predictedPrice, // Η Python στέλνει snake_case
        Map<String, Double> metrics) {
}
