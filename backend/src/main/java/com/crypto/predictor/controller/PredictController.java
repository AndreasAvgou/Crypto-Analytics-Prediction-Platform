package com.crypto.predictor.controller;

import com.crypto.predictor.client.BinanceMarketClient;
import com.crypto.predictor.client.MlClient;
import com.crypto.predictor.dto.Candle;
import com.crypto.predictor.dto.MlResponse;
import com.crypto.predictor.dto.PastForecast;
import com.crypto.predictor.dto.PastVolatilityRequest;
import com.crypto.predictor.dto.VolatilityForecast;
import com.crypto.predictor.dto.VolatilityRequest;
import com.crypto.predictor.service.PreprocessingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

@Slf4j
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

    private static final int PARALLEL = 8;
    private static final int CHECK_DAYS = 90;
    private static final long DAY_SECONDS = 86400;

    @Value("${app.symbols}")
    private List<String> symbols;

    // Μόνο στη μνήμη. Η πρόβλεψη αλλάζει όταν κλείσει νέο ωριαίο κερί.
    private final Map<String, VolatilityForecast> volatility = new ConcurrentHashMap<>();
    private final Map<String, List<PastForecast>> pastVolatility = new ConcurrentHashMap<>();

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
        VolatilityForecast known = currentVolatility(symbol);
        return known != null ? known : forecastVolatility(symbol, market.getClosedHours(BTC, VOLATILITY_HOURS));
    }

    // Τα όρια των προηγούμενων ημερών και αν ίσχυσαν. Αλλάζει μία φορά την ημέρα.
    @GetMapping("/{symbol}/volatility/history")
    public List<PastForecast> getPastVolatility(@PathVariable String symbol) {
        List<PastForecast> known = pastVolatility.get(symbol);
        if (known != null && Instant.now().getEpochSecond() < known.getLast().time() + 2 * DAY_SECONDS) return known;
        int hours = VOLATILITY_HOURS + (CHECK_DAYS + 1) * 24; // Μία ημέρα παραπάνω, για τη σημερινή που δεν έκλεισε
        List<Candle> candles = market.getClosedHours(symbol, hours);
        List<Candle> btc = BTC.equals(symbol) ? candles : market.getClosedHours(BTC, hours);
        List<PastForecast> past = mlClient.getPastVolatility(new PastVolatilityRequest(symbol, candles, btc, CHECK_DAYS));
        if (!past.isEmpty()) pastVolatility.put(symbol, past);
        return past;
    }

    // Όλα τα νομίσματα μαζί, για την κατάταξη. Όσα αποτύχουν λείπουν από τη λίστα.
    @GetMapping("/volatility")
    public List<VolatilityForecast> getAllVolatility() {
        List<String> all = symbols.stream().map(String::trim).toList();
        if (all.stream().anyMatch(s -> currentVolatility(s) == null)) {
            List<Candle> btc = market.getClosedHours(BTC, VOLATILITY_HOURS);
            try (var pool = Executors.newFixedThreadPool(PARALLEL)) {
                List<Future<VolatilityForecast>> jobs = all.stream().map(s -> pool.submit(() -> {
                    VolatilityForecast known = currentVolatility(s);
                    return known != null ? known : forecastVolatility(s, btc);
                })).toList();
                return jobs.stream().map(PredictController::resultOrNull).filter(Objects::nonNull).toList();
            }
        }
        return all.stream().map(volatility::get).toList();
    }

    private static VolatilityForecast resultOrNull(Future<VolatilityForecast> job) {
        try {
            return job.get();
        } catch (Exception e) {
            log.warn("Volatility forecast failed: {}", e.getMessage());
            return null;
        }
    }

    private VolatilityForecast currentVolatility(String symbol) {
        VolatilityForecast known = volatility.get(symbol);
        return known != null && known.start() == Instant.now().getEpochSecond() / 3600 * 3600 ? known : null;
    }

    private VolatilityForecast forecastVolatility(String symbol, List<Candle> btc) {
        List<Candle> candles = BTC.equals(symbol) ? btc : market.getClosedHours(symbol, VOLATILITY_HOURS);
        VolatilityForecast forecast = mlClient.getVolatility(new VolatilityRequest(symbol, candles, btc));
        volatility.put(symbol, forecast);
        return forecast;
    }
}