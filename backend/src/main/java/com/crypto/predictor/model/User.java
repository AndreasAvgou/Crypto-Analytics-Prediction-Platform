package com.crypto.predictor.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDateTime;

/**
 * Entity class representing a User in the Enterprise Crypto Analytics system.
 * Supports Google OAuth2 and Stripe integration.
 */
@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fullName;

    @Column(unique = true, nullable = false)
    private String email;

    // Google-specific ID (Sub) from OAuth2
    @Column(name = "google_id")
    private String googleId;

    // Stripe Customer ID for subscription management
    @Column(name = "stripe_customer_id")
    private String stripeCustomerId;

    // Roles: ROLE_FREE, ROLE_PREMIUM
    @Column(nullable = false)
    private String role;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    // Χρησιμοποιείται για να αρχικοποιούμε την ημερομηνία αυτόματα
    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.role == null) {
            this.role = "ROLE_FREE";
        }
    }
}