package com.crypto.predictor.util;

import com.crypto.predictor.model.CryptoPrice;
import java.io.PrintWriter;
import java.util.List;

public class CsvExporter {
    public static void writePricesToCsv(PrintWriter writer, List<CryptoPrice> prices) {
        writer.println("Timestamp,Symbol,Open,High,Low,Close,Volume");
        for (CryptoPrice p : prices) {
            writer.printf("%s,%s,%.2f,%.2f,%.2f,%.2f,%.2f%n",
                    p.getTimestamp(), p.getSymbol(), p.getOpen(),
                    p.getHigh(), p.getLow(), p.getClose(), p.getVolume());
        }
    }
}