package com.crypto.predictor.client;

import com.crypto.predictor.dto.NewsItem;
import com.crypto.predictor.dto.SentimentDay;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.net.http.HttpClient;
import java.time.Duration;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

// Οι δύο πηγές εκτός Binance. Δεν στέλνεται τίποτα πέρα από το ερώτημα.
@Service
public class InsightClient {
    private static final String NEWS_LINKS = "https://news.google.com/";

    private final RestClient restClient = RestClient.builder().requestFactory(requestFactory()).build();

    private record FearGreed(List<Row> data) {
        private record Row(String value, String value_classification, String timestamp) {
        }
    }

    private static JdkClientHttpRequestFactory requestFactory() {
        var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
        factory.setReadTimeout(Duration.ofSeconds(10));
        return factory;
    }

    // Από την παλαιότερη ημέρα στη νεότερη
    public List<SentimentDay> getSentiment(int days) {
        FearGreed answer = restClient.get().uri("https://api.alternative.me/fng/?limit={days}", days).retrieve().body(FearGreed.class);
        if (answer == null || answer.data() == null || answer.data().isEmpty()) throw new IllegalStateException("Empty sentiment index");
        return answer.data().stream()
                .map(r -> new SentimentDay(Long.parseLong(r.timestamp()), Integer.parseInt(r.value()), r.value_classification()))
                .sorted(Comparator.comparingLong(SentimentDay::time))
                .toList();
    }

    // Ελληνικοί τίτλοι από τις Ειδήσεις Google, από τον νεότερο στον παλαιότερο
    public List<NewsItem> searchNews(String query) {
        byte[] xml = restClient.get().uri("https://news.google.com/rss/search?q={query}&hl=el&gl=GR&ceid=GR:el", query).retrieve().body(byte[].class);
        return parse(xml);
    }

    private static List<NewsItem> parse(byte[] xml) {
        try {
            DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true); // Ξένο αρχείο: χωρίς εξωτερικές αναφορές
            NodeList rows = factory.newDocumentBuilder().parse(new ByteArrayInputStream(xml)).getElementsByTagName("item");
            List<NewsItem> items = new ArrayList<>();
            Set<String> titles = new HashSet<>();
            for (int i = 0; i < rows.getLength(); i++) {
                Element row = (Element) rows.item(i);
                String source = text(row, "source");
                String title = text(row, "title");
                if (!source.isEmpty() && title.endsWith(" - " + source)) title = title.substring(0, title.length() - source.length() - 3).strip();
                String link = text(row, "link");
                if (title.isEmpty() || !link.startsWith(NEWS_LINKS) || !titles.add(title.toLowerCase())) continue;
                long time = ZonedDateTime.parse(text(row, "pubDate"), DateTimeFormatter.RFC_1123_DATE_TIME).toEpochSecond();
                items.add(new NewsItem(title, source.replaceAll("[\\s-]+$", ""), link, time));
            }
            items.sort(Comparator.comparingLong(NewsItem::time).reversed());
            return items;
        } catch (Exception e) {
            throw new IllegalStateException("Unreadable news feed", e);
        }
    }

    private static String text(Element row, String tag) {
        NodeList found = row.getElementsByTagName(tag);
        return found.getLength() == 0 ? "" : found.item(0).getTextContent().strip();
    }
}
