package com.crypto.predictor.controller;

import com.crypto.predictor.model.User;
import com.crypto.predictor.repository.UserRepository;
import com.stripe.model.Event;
import com.stripe.net.Webhook;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/webhooks")
public class StripeWebhookController {

    @Value("${stripe.webhook.secret}")
    private String endpointSecret;

    private final UserRepository userRepository;

    public StripeWebhookController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @PostMapping("/stripe")
    public String handleStripeEvent(@RequestBody String payload, @RequestHeader("Stripe-Signature") String sigHeader) {
        try {
            Event event = Webhook.constructEvent(payload, sigHeader, endpointSecret);

            if ("checkout.session.completed".equals(event.getType())) {
                // Λογική αναβάθμισης χρήστη σε Premium
                String customerEmail = event.getDataObjectDeserializer().getObject().get().asJsonObject()
                        .get("customer_details").getAsJsonObject().get("email").getAsString();
                User user = userRepository.findByEmail(customerEmail).orElseThrow();
                user.setRole("ROLE_PREMIUM");
                userRepository.save(user);
            }
            return "Success";
        } catch (Exception e) {
            return "Failure";
        }
    }
}