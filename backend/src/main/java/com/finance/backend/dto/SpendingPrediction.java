package com.finance.backend.dto;

import lombok.Data;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class SpendingPrediction {
    private String month;
    private String category;
    private Double predictedAmount;
    private String confidence;
    private String trend;
    private Double lowerBound;
    private Double upperBound;
}
