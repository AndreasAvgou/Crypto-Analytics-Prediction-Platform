package com.crypto.predictor.repository;

import com.crypto.predictor.model.CryptoPrice;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CryptoRepository extends JpaRepository<CryptoPrice, Long> {

    // Για το Real-time Dashboard
    Optional<CryptoPrice> findFirstBySymbolOrderByTimestampDesc(String symbol);

    // Για το ML Window (τελευταίες 60 τιμές)
    List<CryptoPrice> findTop60BySymbolOrderByTimestampDesc(String symbol);

    // Για το EDA (ιστορικά δεδομένα)
    List<CryptoPrice> findAllBySymbolOrderByTimestampDesc(String symbol);
}