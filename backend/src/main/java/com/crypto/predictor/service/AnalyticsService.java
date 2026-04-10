package com.crypto.predictor.service;

import com.crypto.predictor.model.CryptoPrice;
import com.crypto.predictor.repository.CryptoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.DoubleSummaryStatistics;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final CryptoRepository repository;

    public Map<String, Object> getExploratoryDataAnalysis(String symbol) {
        List<Double> prices = repository.findRecentPrices(symbol);

        // Υπολογισμός βασικών στατιστικών (Mean, Min, Max, Count)
        DoubleSummaryStatistics stats = prices.stream()
                .mapToDouble(Double::doubleValue)
                .summaryStatistics();

        return Map.of(
                "symbol", symbol,
                "mean", stats.getAverage(),
                "max", stats.getMax(),
                "min", stats.getMin(),
                "count", stats.getCount(),
                "variance", calculateVariance(prices, stats.getAverage()));
    }

    private double calculateVariance(List<Double> data, double mean) {
        return data.stream()
                .mapToDouble(p -> Math.pow(p - mean, 2))
                .average()
                .orElse(0.0);
    }
}