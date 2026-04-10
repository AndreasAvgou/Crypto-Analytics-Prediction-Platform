package com.crypto.predictor.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record BinanceDto(
        @JsonProperty("s") String symbol,
        @JsonProperty("c") Double closePrice,
        @JsonProperty("h") Double highPrice,
        @JsonProperty("l") Double lowPrice,
        @JsonProperty("v") Double volume,
        @JsonProperty("p") Double priceChangePercent) {
}