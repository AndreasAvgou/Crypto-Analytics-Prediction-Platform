package com.crypto.predictor.controller;

import com.crypto.predictor.model.User;
import com.crypto.predictor.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;

    @GetMapping("/me")
    public Map<String, Object> getUserInfo(@AuthenticationPrincipal OAuth2User principal) {
        if (principal == null)
            return Map.of("authenticated", false);

        String email = principal.getAttribute("email");
        User user = userRepository.findByEmail(email).orElseThrow();

        return Map.of(
                "authenticated", true,
                "name", user.getFullName(),
                "email", user.getEmail(),
                "role", user.getRole(),
                "stripeId", user.getStripeCustomerId() != null ? user.getStripeCustomerId() : "");
    }
}