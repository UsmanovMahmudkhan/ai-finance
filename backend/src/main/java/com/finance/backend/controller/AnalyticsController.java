package com.finance.backend.controller;

import com.finance.backend.service.AnalyticsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
@CrossOrigin(origins = "*")
public class AnalyticsController {

    @Autowired
    private AnalyticsService analyticsService;

    @GetMapping("/spending")
    public ResponseEntity<List<Map<String, Object>>> getSpending(
            @RequestParam("userId") Long userId,
            @RequestParam("period") String period) {

        switch (period.toLowerCase()) {
            case "day":
                return ResponseEntity.ok(analyticsService.getDailySpending(userId));
            case "month":
                return ResponseEntity.ok(analyticsService.getMonthlySpending(userId));
            case "year":
                return ResponseEntity.ok(analyticsService.getYearlySpending(userId));
            default:
                return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/categories")
    public ResponseEntity<List<Map<String, Object>>> getCategorySpending(@RequestParam("userId") Long userId) {
        return ResponseEntity.ok(analyticsService.getCategorySpending(userId));
    }

    @GetMapping("/suggestions")
    public ResponseEntity<Map<String, Object>> getSuggestions(@RequestParam("userId") Long userId) {
        return ResponseEntity.ok(analyticsService.getSpendingAdvice(userId));
    }

    @GetMapping("/predictions")
    public ResponseEntity<Map<String, Object>> getPredictions(@RequestParam("userId") Long userId) {
        return ResponseEntity.ok(analyticsService.getSpendingPredictions(userId));
    }

    @GetMapping("/category-trends")
    public ResponseEntity<List<Map<String, Object>>> getCategoryTrends(
            @RequestParam("userId") Long userId,
            @RequestParam(value = "category", required = false) String category) {

        if (category != null && !category.isEmpty()) {
            return ResponseEntity.ok(analyticsService.getCategoryTrend(userId, category));
        } else {
            return ResponseEntity.ok(analyticsService.getAllCategoryTrends(userId));
        }
    }
}
