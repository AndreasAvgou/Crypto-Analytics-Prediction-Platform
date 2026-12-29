package com.crypto.predictor.dto;

import java.util.Map;

// low, high: όρια τιμής από start έως end (δευτερόλεπτα UTC). level: από 0 (ήρεμα) έως 1 (έντονα)
// για το ίδιο νόμισμα. coverage: πόσο συχνά ίσχυσαν τα όρια στη δοκιμή, κενό αν έχει λίγο ιστορικό.
public record VolatilityForecast(
        String symbol,
        double price,
        double low,
        double high,
        long start,
        long end,
        Double level,
        Double coverage,
        Map<String, Double> metrics) {
}
