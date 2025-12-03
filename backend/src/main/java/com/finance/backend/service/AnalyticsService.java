package com.finance.backend.service;

import com.finance.backend.repository.TransactionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class AnalyticsService {

    @Autowired
    private TransactionRepository transactionRepository;

    public List<Map<String, Object>> getDailySpending(Long userId) {
        return transactionRepository.findDailySpending(userId);
    }

    public List<Map<String, Object>> getMonthlySpending(Long userId) {
        return transactionRepository.findMonthlySpending(userId);
    }

    public List<Map<String, Object>> getYearlySpending(Long userId) {
        return transactionRepository.findYearlySpending(userId);
    }

    public List<Map<String, Object>> getCategorySpending(Long userId) {
        return transactionRepository.findCategorySpending(userId);
    }

    @Autowired
    private PythonAIServiceClient aiServiceClient;

    public Map<String, Object> getSpendingAdvice(Long userId) {
        List<Map<String, Object>> categorySpending = getCategorySpending(userId);
        List<Map<String, Object>> monthlySpending = getMonthlySpending(userId);

        Map<String, Object> data = new java.util.HashMap<>();
        data.put("category_breakdown", categorySpending);
        data.put("monthly_trend", monthlySpending);

        return aiServiceClient.getSpendingAdvice(data);
    }
}
