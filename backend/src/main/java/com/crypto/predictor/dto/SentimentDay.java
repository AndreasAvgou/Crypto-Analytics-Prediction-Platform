package com.crypto.predictor.dto;

// Δείκτης φόβου και απληστίας, 0 έως 100, για την ημέρα που αρχίζει στο time (δευτερόλεπτα UTC)
public record SentimentDay(long time, int value, String label) {
}
