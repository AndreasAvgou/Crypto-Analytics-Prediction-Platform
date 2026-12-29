package com.crypto.predictor.dto;

// Τα όρια για το 24ωρο που άρχισε στο time (δευτερόλεπτα UTC), και πού έφτασε τελικά η τιμή
public record PastForecast(
        long time,
        double price,
        double low,
        double high,
        double reachedLow,
        double reachedHigh,
        boolean inside) {
}
