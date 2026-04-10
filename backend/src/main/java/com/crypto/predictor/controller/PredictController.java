package com.crypto.predictor.controller;

import com.crypto.predictor.client.MlClient;
import com.crypto.predictor.dto.MlResponse;
import com.crypto.predictor.repository.CryptoRepository;
import com.crypto.predictor.service.PreprocessingService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/predict")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:3000") // Σύνδεση με React
public class PredictController {

    private final CryptoRepository repository;
    private final PreprocessingService preprocessing;
    private final MlClient mlClient;

    @GetMapping("/{symbol}")
    public MlResponse getLiveForecast(@PathVariable String symbol, @RequestParam String algo) {
        // 1. Λήψη δεδομένων από τη βάση
        List<Double> rawPrices = repository.findRecentPrices(symbol);

        // 2. Preprocessing (Στάδιο 1)
        List<Double> cleanPrices = preprocessing.cleanAndNormalize(rawPrices);

        // 3. Inference μέσω Python (Στάδιο 3)
        return mlClient.getPrediction(symbol, algo, cleanPrices);
    }
}