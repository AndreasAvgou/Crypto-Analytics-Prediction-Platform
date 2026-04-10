package com.crypto.predictor.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "predictions")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Prediction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String symbol;

    @Column(nullable = false)
    private String algorithm; // "LSTM", "GRU", "RF"

    private Double predictedPrice;

    private Double actualPrice; // Συμπληρώνεται αργότερα για υπολογισμό RMSE

    private Double rmse; // Το σφάλμα που επέστρεψε η Python

    private LocalDateTime timestamp;
}