package com.crypto.predictor.service;

import com.crypto.predictor.model.CryptoPrice;
import com.crypto.predictor.repository.CryptoRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class BinanceStreamService {

    private final CryptoRepository repository;
    private final ObjectMapper objectMapper;

    public void initStream() {
        var client = new StandardWebSocketClient();
        String url = "wss://stream.binance.com:9443/ws/btcusdt@ticker";

        client.doHandshake(new TextWebSocketHandler() {
            @Override
            protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
                JsonNode node = objectMapper.readTree(message.getPayload());

                CryptoPrice price = new CryptoPrice();
                price.setSymbol(node.get("s").asText());
                price.setClose(node.get("c").asDouble());
                price.setHigh(node.get("h").asDouble());
                price.setLow(node.get("l").asDouble());
                price.setVolume(node.get("v").asDouble());
                price.setTimestamp(LocalDateTime.now());

                repository.save(price);
            }
        }, url);
    }
}