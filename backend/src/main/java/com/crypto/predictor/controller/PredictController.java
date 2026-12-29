package com.crypto.predictor.controller;

import com.crypto.predictor.client.BinanceMarketClient;
import com.crypto.predictor.client.MlClient;
import com.crypto.predictor.dto.Candle;
import com.crypto.predictor.dto.MlResponse;
import com.crypto.predictor.dto.VolatilityForecast;
import com.crypto.predictor.dto.VolatilityRequest;
import com.crypto.predictor.service.PreprocessingService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/predict")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:8012") // Σύνδεση με React
public class PredictController {

    private static final int WINDOW = 60; // Ίδιο με το WINDOW στο ml-service/preprocessing.py
    private static final int VOLATILITY_HOURS = 720; // Ίδιο με το HISTORY στο ml-service/volatility.py
    private static final String BTC = "BTCUSDT"; // Η κίνησή του επηρεάζει όλα τα νομίσματα

    private final BinanceMarketClient market;
    private final PreprocessingService preprocessing;
    private final MlClient mlClient;

    @GetMapping("/{symbol}")
    public MlResponse getLiveForecast(@PathVariable String symbol, @RequestParam String algo) {
        // 1. Λήψη ωριαίων τιμών, όπως στην εκπαίδευση των μοντέλων
        List<Double> rawPrices = market.getClosedHours(symbol, WINDOW).stream().map(Candle::close).toList();

        // 2. Preprocessing (Στάδιο 1)
        List<Double> cleanPrices = preprocessing.clean(rawPrices);

        // 3. Inference μέσω Python (Στάδιο 3)
        return mlClient.getPrediction(symbol, algo, cleanPrices);
    }

    // Πόσο θα κινηθεί η τιμή το επόμενο 24ωρο, όχι προς τα πού
    @GetMapping("/{symbol}/volatility")
    public VolatilityForecast getVolatility(@PathVariable String symbol) {
        List<Candle> candles = market.getClosedHours(symbol, VOLATILITY_HOURS);
        List<Candle> btc = BTC.equals(symbol) ? candles : market.getClosedHours(BTC, VOLATILITY_HOURS);
        return mlClient.getVolatility(new VolatilityRequest(symbol, candles, btc));
    }
}