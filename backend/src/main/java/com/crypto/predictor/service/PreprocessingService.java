package com.crypto.predictor.service;

import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class PreprocessingService {

    // Αφαιρεί κενές τιμές και NaN. Η κανονικοποίηση γίνεται μόνο στην Python, με τον scaler του training.
    public List<Double> clean(List<Double> rawData) {
        return rawData.stream()
                .filter(v -> v != null && Double.isFinite(v))
                .toList();
    }
}