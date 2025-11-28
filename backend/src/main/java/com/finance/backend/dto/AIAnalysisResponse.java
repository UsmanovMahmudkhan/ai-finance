package com.finance.backend.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class AIAnalysisResponse {
    private String status;
    private String raw_text;
    private ExtractedData data;

    @Data
    public static class ExtractedData {
        private String merchant_name;
        private String date; // YYYY-MM-DD
        private BigDecimal total_amount;
        private String currency;
        private List<ExtractedItem> items;
    }

    @Data
    public static class ExtractedItem {
        private String description;
        private Integer quantity;
        private BigDecimal unit_price;
        private String category;
    }
}
