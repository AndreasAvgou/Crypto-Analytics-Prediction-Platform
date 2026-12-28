package com.crypto.predictor.util;

import com.crypto.predictor.model.CryptoPrice;
import java.io.PrintWriter;
import java.math.BigDecimal;
import java.util.List;

public class CsvExporter {
    public static void writePricesToCsv(PrintWriter writer, List<CryptoPrice> prices) {
        writer.println("Timestamp,Symbol,Open,High,Low,Close,Volume");
        for (CryptoPrice p : prices) {
            writer.println(String.join(",", p.getTimestamp().toString(), p.getSymbol(), plain(p.getOpen()),
                    plain(p.getHigh()), plain(p.getLow()), plain(p.getClose()), plain(p.getVolume())));
        }
    }

    // Όλα τα δεκαδικά, γιατί κάποια νομίσματα κοστίζουν λιγότερο από 1 $
    private static String plain(Double value) {
        return value == null ? "" : BigDecimal.valueOf(value).toPlainString();
    }
}
