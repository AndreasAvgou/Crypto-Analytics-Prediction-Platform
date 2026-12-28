package com.crypto.predictor.client;

import com.crypto.predictor.dto.MlRequest;
import com.crypto.predictor.dto.MlResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import java.util.List;

@Service
public class MlClient {
    private final RestClient restClient;

    public MlClient(@Value("${app.ml-service-url}") String mlServiceUrl) {
        this.restClient = RestClient.create(mlServiceUrl);
    }

    public MlResponse getPrediction(String symbol, String algo, List<Double> prices) {
        return restClient.post()
                .uri("/predict")
                .body(new MlRequest(symbol, algo, prices))
                .retrieve()
                .body(MlResponse.class);
    }
}