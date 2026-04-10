package com.crypto.predictor.controller;

import com.crypto.predictor.model.CryptoPrice;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

@Controller
public class WsPriceController {

    // Όταν η BinanceService στέλνει δεδομένα, αυτά αναμεταδίδονται εδώ
    @MessageMapping("/live-updates")
    @SendTo("/topic/prices")
    public CryptoPrice broadcastPrice(CryptoPrice price) {
        return price;
    }
}