package com.crypto.predictor.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "crypto_prices", indexes = @Index(columnList = "symbol, recorded_at"))
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CryptoPrice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String symbol;

    private Double open;
    private Double high;
    private Double low;
    private Double close;
    private Double volume;

    @Column(name = "recorded_at")
    private LocalDateTime timestamp;
}