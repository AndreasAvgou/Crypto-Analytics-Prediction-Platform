package com.crypto.predictor.client;

import com.crypto.predictor.dto.Candle;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import java.util.List;

@Service
public class BinanceMarketClient {
    private final RestClient restClient = RestClient.create("https://api.binance.com");

    // Από το παλαιότερο στο νεότερο. Το τελευταίο κερί είναι αυτό που σχηματίζεται τώρα.
    public List<Candle> getCandles(String symbol, String interval, int limit) {
        List<List<Object>> rows = restClient.get()
                .uri("/api/v3/klines?symbol={symbol}&interval={interval}&limit={limit}", symbol, interval, limit)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {
                });
        return rows.stream()
                .map(row -> new Candle(((Number) row.get(0)).longValue() / 1000,
                        number(row.get(1)), number(row.get(2)), number(row.get(3)), number(row.get(4)), number(row.get(5)),
                        number(row.get(7))))
                .toList();
    }

    // Τα τελευταία ωριαία κλεισίματα, χωρίς την ώρα που τρέχει
    public List<Double> getHourlyCloses(String symbol, int count) {
        return getCandles(symbol, "1h", count + 1).stream()
                .limit(count)
                .map(Candle::close)
                .toList();
    }

    private static double number(Object value) {
        return Double.parseDouble(value.toString());
    }
}
