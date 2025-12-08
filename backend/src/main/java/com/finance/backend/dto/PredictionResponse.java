package com.finance.backend.dto;

import lombok.Data;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;
import java.util.List;
import java.util.Map;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class PredictionResponse {
    private List<SpendingPrediction> predictions;
    private List<String> overallInsights;
    private Map<String, Double> totalPredicted;
}
