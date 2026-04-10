package com.crypto.predictor.repository;

import com.crypto.predictor.model.Prediction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

/**
 * Repository for storing and retrieving ML model predictions.
 * Essential for comparing Algorithm performance (Stage 3).
 */
@Repository
public interface PredictionRepository extends JpaRepository<Prediction, Long> {

    // Επιστρέφει τις προβλέψεις για ένα συγκεκριμένο νόμισμα και αλγόριθμο
    List<Prediction> findBySymbolAndAlgorithmOrderByTimestampDesc(String symbol, String algorithm);

    // Επιστρέφει τις τελευταίες προβλέψεις για σύγκριση στο React Dashboard
    List<Prediction> findTop10BySymbolOrderByTimestampDesc(String symbol);
}