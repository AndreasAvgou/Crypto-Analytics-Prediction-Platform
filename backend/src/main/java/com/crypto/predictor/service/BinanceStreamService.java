package com.crypto.predictor.service;

import com.crypto.predictor.model.CryptoPrice;
import com.crypto.predictor.repository.CryptoRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Service
public class BinanceStreamService {

    // Η Binance στέλνει κάθε δευτερόλεπτο. Αποθηκεύουμε πιο αραιά για να μη φουσκώνει η βάση.
    private static final Duration SAVE_INTERVAL = Duration.ofSeconds(5);

    private final CryptoRepository repository;
    private final ObjectMapper objectMapper;
    private final String url;
    private final Map<String, LocalDateTime> lastSaved = new ConcurrentHashMap<>();
    private volatile WebSocketSession session;

    public BinanceStreamService(CryptoRepository repository, ObjectMapper objectMapper,
            @Value("${app.symbols}") List<String> symbols) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.url = "wss://stream.binance.com:9443/stream?streams=" + symbols.stream()
                .map(symbol -> symbol.toLowerCase() + "@ticker")
                .collect(Collectors.joining("/"));
    }

    // Συνδέεται στην εκκίνηση και ξανασυνδέεται αν κοπεί (η Binance κλείνει τη σύνδεση κάθε 24 ώρες)
    @Scheduled(fixedDelay = 10_000)
    public void ensureConnected() throws Exception {
        if (session == null || !session.isOpen()) {
            session = new StandardWebSocketClient().execute(new TextWebSocketHandler() {
                @Override
                protected void handleTextMessage(WebSocketSession session, TextMessage message) {
                    save(objectMapper.readTree(message.getPayload()).get("data"));
                }
            }, url).get(15, TimeUnit.SECONDS);
        }
    }

    private void save(JsonNode ticker) {
        String symbol = ticker.get("s").asString();
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        LocalDateTime previous = lastSaved.get(symbol);
        if (previous != null && now.isBefore(previous.plus(SAVE_INTERVAL))) {
            return;
        }

        CryptoPrice price = new CryptoPrice();
        price.setSymbol(symbol);
        price.setOpen(ticker.get("o").asDouble());
        price.setClose(ticker.get("c").asDouble());
        price.setHigh(ticker.get("h").asDouble());
        price.setLow(ticker.get("l").asDouble());
        price.setVolume(ticker.get("v").asDouble());
        price.setTimestamp(now);
        repository.save(price);
        lastSaved.put(symbol, now);
    }
}
