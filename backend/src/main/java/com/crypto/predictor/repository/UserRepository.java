package com.crypto.predictor.repository;

import com.crypto.predictor.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

/**
 * Repository for User management and Authentication.
 * Supports Google OAuth2 and Stripe customer mapping.
 */
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    // Χρησιμοποιείται από το CustomOAuth2UserService για το Google Login
    Optional<User> findByEmail(String email);

    // Χρησιμοποιείται από το StripeWebhookController
    Optional<User> findByStripeCustomerId(String stripeCustomerId);
}