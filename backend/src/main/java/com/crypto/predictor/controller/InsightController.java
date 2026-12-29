package com.crypto.predictor.controller;

import com.crypto.predictor.client.InsightClient;
import com.crypto.predictor.dto.NewsItem;
import com.crypto.predictor.dto.SentimentDay;
import com.crypto.predictor.service.TimedCache;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import java.time.Duration;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@RestController
@RequestMapping("/api/v1/insight")
@RequiredArgsConstructor
public class InsightController {

    private static final int YEAR = 366;
    private static final Pattern NAME = Pattern.compile("[\\p{L}\\d. ]{2,30}");

    private final InsightClient client;

    @Value("${app.symbols}")
    private List<String> symbols;

    private final TimedCache<List<SentimentDay>> sentiment = new TimedCache<>(Duration.ofHours(1));
    // Η Google αρνείται όταν δέχεται πολλά αιτήματα μαζί, γι' αυτό τα νέα μένουν 15 λεπτά στη μνήμη
    private final TimedCache<List<NewsItem>> news = new TimedCache<>(Duration.ofMinutes(15));

    @GetMapping("/sentiment")
    public List<SentimentDay> getSentiment() {
        return sentiment.get("sentiment", () -> client.getSentiment(YEAR));
    }

    @GetMapping("/news")
    public List<NewsItem> getNews() {
        return news.get("market", () -> client.searchNews("(bitcoin OR crypto OR κρυπτονόμισμα OR κρυπτονομίσματα) when:3d"));
    }

    // names: πώς γράφεται το νόμισμα στους τίτλους
    @GetMapping("/news/{symbol}")
    public List<NewsItem> getCoinNews(@PathVariable String symbol, @RequestParam List<String> names) {
        if (symbols.stream().noneMatch(s -> s.trim().equals(symbol)) || names.isEmpty() || names.size() > 4
                || !names.stream().allMatch(n -> NAME.matcher(n).matches())) {
            throw new IllegalArgumentException("Unknown coin");
        }
        return news.get(symbol, () -> {
            String wanted = names.stream().map(n -> '"' + n + '"').collect(Collectors.joining(" OR ", "(", ")"));
            // Το Sky ή το Render σημαίνουν και άλλα: κρατάμε όσους τίτλους γράφουν το όνομα ή το σύμβολο ως ολόκληρη λέξη
            Pattern title = Pattern.compile(Stream.concat(names.stream(), Stream.of(symbol.replaceFirst("USDT$", "")))
                    .map(Pattern::quote).collect(Collectors.joining("|", "(?<![\\p{L}\\d])(?:", ")(?![\\p{L}\\d])")));
            return client.searchNews(wanted + " (crypto OR bitcoin OR κρυπτονόμισμα OR κρυπτονομίσματα OR token) when:30d").stream()
                    .filter(item -> title.matcher(item.title()).find())
                    .toList();
        });
    }
}
