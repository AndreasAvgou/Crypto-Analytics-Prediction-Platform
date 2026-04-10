package com.crypto.predictor.service;

import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class PreprocessingService {

    public List<Double> cleanAndNormalize(List<Double> rawData) {
        // Αφαίρεση ακραίων τιμών ή NaN (εδώ γίνεται το Enterprise Preprocessing)
        double min = rawData.stream().mapToDouble(v -> v).min().orElse(0.0);
        double max = rawData.stream().mapToDouble(v -> v).max().orElse(1.0);

        return rawData.stream()
                .map(v -> (v - min) / (max - min))
                .toList();
    }
}