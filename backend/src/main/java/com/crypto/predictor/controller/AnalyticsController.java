package com.crypto.predictor.controller;

import com.crypto.predictor.model.CryptoPrice;
import com.crypto.predictor.service.AnalyticsService;
import com.crypto.predictor.util.CsvExporter;
import com.crypto.predictor.repository.CryptoRepository;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final CryptoRepository repository;

    @Value("${app.symbols}")
    private List<String> symbols;

    @GetMapping("/symbols")
    public List<String> getSymbols() {
        return symbols;
    }

    @GetMapping("/stats/{symbol}")
    public Map<String, Object> getStats(@PathVariable String symbol) {
        return analyticsService.getExploratoryDataAnalysis(symbol);
    }

    // Οι τελευταίες 300 τιμές, από την παλαιότερη στη νεότερη
    @GetMapping("/prices/{symbol}")
    public List<CryptoPrice> getPrices(@PathVariable String symbol) {
        return repository.findTop300BySymbolOrderByTimestampDesc(symbol).reversed();
    }

    @GetMapping("/export/{symbol}")
    public void exportCsv(@PathVariable String symbol, HttpServletResponse response) throws IOException {
        response.setContentType("text/csv");
        response.setHeader("Content-Disposition", "attachment; filename=" + symbol + "_data.csv");

        var data = repository.findAllBySymbolOrderByTimestampDesc(symbol);
        CsvExporter.writePricesToCsv(response.getWriter(), data);
    }
}