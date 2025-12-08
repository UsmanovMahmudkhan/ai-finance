package com.finance.backend.service;

import com.finance.backend.dto.AIAnalysisResponse;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import java.nio.file.Path;

import org.springframework.beans.factory.annotation.Value;

@Service
public class PythonAIServiceClient {

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${ai.service.url}")
    private String aiServiceUrl;

    public AIAnalysisResponse analyzeReceipt(Path imagePath) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new FileSystemResource(imagePath));

        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

        return restTemplate.postForObject(aiServiceUrl, requestEntity, AIAnalysisResponse.class);
    }

    public java.util.Map<String, Object> getSpendingAdvice(java.util.Map<String, Object> spendingData) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<java.util.Map<String, Object>> requestEntity = new HttpEntity<>(spendingData, headers);

        String adviceUrl = aiServiceUrl.replace("/process_receipt", "/analyze_spending");
        return restTemplate.postForObject(adviceUrl, requestEntity, java.util.Map.class);
    }

    public java.util.Map<String, Object> generateGoals(java.util.Map<String, Object> spendingData) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<java.util.Map<String, Object>> requestEntity = new HttpEntity<>(spendingData, headers);

        String goalsUrl = aiServiceUrl.replace("/process_receipt", "/generate_goals");
        return restTemplate.postForObject(goalsUrl, requestEntity, java.util.Map.class);
    }

    public java.util.Map<String, Object> getPredictions(java.util.Map<String, Object> historicalData) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<java.util.Map<String, Object>> requestEntity = new HttpEntity<>(historicalData, headers);

        String predictUrl = aiServiceUrl.replace("/process_receipt", "/predict_spending");
        return restTemplate.postForObject(predictUrl, requestEntity, java.util.Map.class);
    }
}
