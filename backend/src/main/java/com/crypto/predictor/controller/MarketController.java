package com.crypto.predictor.controller;

import com.crypto.predictor.client.BinanceMarketClient;
import com.crypto.predictor.dto.Candle;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/v1/market")
@RequiredArgsConstructor
public class MarketController {

    // Χρονικά διαστήματα του γραφήματος: διάρκεια κεριού και πλήθος
    public enum Range {
        DAY("15m", 96), WEEK("1h", 168), MONTH("4h", 180), YEAR("1d", 365);

        private final String interval;
        private final int limit;

        Range(String interval, int limit) {
            this.interval = interval;
            this.limit = limit;
        }
    }

    private static final int MAX_WARMUP = 500;

    private final BinanceMarketClient market;

    @Value("${app.symbols}")
    private List<String> symbols;

    @GetMapping("/symbols")
    public List<String> getSymbols() {
        return symbols.stream().map(String::trim).toList();
    }

    // warmup: επιπλέον κεριά πριν από το διάστημα, ώστε οι δείκτες να έχουν τιμή από την αρχή του
    @GetMapping("/candles/{symbol}")
    public List<Candle> getCandles(@PathVariable String symbol, @RequestParam Range range,
                                   @RequestParam(defaultValue = "0") int warmup) {
        return market.getCandles(symbol, range.interval, range.limit + Math.clamp(warmup, 0, MAX_WARMUP));
    }

    // Όλο το ημερήσιο ιστορικό, για τον υπολογισμό DCA
    @GetMapping("/history/{symbol}")
    public List<Candle> getHistory(@PathVariable String symbol) {
        return market.getDailyHistory(symbol);
    }
}
