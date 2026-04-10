package com.crypto.predictor.client;

import com.crypto.predictor.dto.MlRequest;
import com.crypto.predictor.dto.MlResponse;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class MlClient {
    private final RestClient restClient;

    public MlClient() {
        this.restClient = RestClient.create("http://ml-engine:8000");
    }

    public MlResponse getPrediction(String symbol, String algo, List<Double> prices) {
        return restClient.post()
                .uri("/predict")
                .body(new MlRequest(symbol, algo, prices))
                .retrieve()
                .body(MlResponse.class);
    }
}