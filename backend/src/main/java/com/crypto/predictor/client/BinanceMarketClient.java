package com.crypto.predictor.client;

import com.crypto.predictor.dto.Candle;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import java.util.ArrayList;
import java.util.List;

@Service
public class BinanceMarketClient {
    private final RestClient restClient = RestClient.create("https://api.binance.com");

    private static final int MAX_CANDLES = 1000; // Το μέγιστο ανά αίτημα της Binance

    // Από το παλαιότερο στο νεότερο. Το τελευταίο κερί είναι αυτό που σχηματίζεται τώρα.
    public List<Candle> getCandles(String symbol, String interval, int limit) {
        return fetch("/api/v3/klines?symbol={symbol}&interval={interval}&limit={limit}", symbol, interval, limit);
    }

    // Ημερήσια κεριά από την πρώτη μέρα που υπάρχει το ζεύγος στη Binance
    public List<Candle> getDailyHistory(String symbol) {
        List<Candle> history = new ArrayList<>();
        List<Candle> page;
        do {
            long start = history.isEmpty() ? 0 : (history.getLast().time() + 1) * 1000;
            page = fetch("/api/v3/klines?symbol={symbol}&interval=1d&limit={limit}&startTime={start}", symbol, MAX_CANDLES, start);
            history.addAll(page);
        } while (page.size() == MAX_CANDLES);
        return history;
    }

    // Τα τελευταία ωριαία κεριά, χωρίς την ώρα που τρέχει
    public List<Candle> getClosedHours(String symbol, int count) {
        List<Candle> candles = getCandles(symbol, "1h", count + 1);
        return candles.subList(0, Math.max(0, candles.size() - 1));
    }

    private List<Candle> fetch(String uri, Object... variables) {
        List<List<Object>> rows = restClient.get()
                .uri(uri, variables)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {
                });
        return rows.stream()
                .map(row -> new Candle(((Number) row.get(0)).longValue() / 1000,
                        number(row.get(1)), number(row.get(2)), number(row.get(3)), number(row.get(4)), number(row.get(5)),
                        number(row.get(7))))
                .toList();
    }

    private static double number(Object value) {
        return Double.parseDouble(value.toString());
    }
}
