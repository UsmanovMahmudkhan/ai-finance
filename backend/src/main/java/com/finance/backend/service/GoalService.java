package com.finance.backend.service;

import com.finance.backend.model.Goal;
import com.finance.backend.model.User;
import com.finance.backend.repository.GoalRepository;
import com.finance.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class GoalService {

    @Autowired
    private GoalRepository goalRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PythonAIServiceClient aiServiceClient;

    @Autowired
    private AnalyticsService analyticsService;

    public List<Goal> getUserGoals(Long userId) {
        return goalRepository.findByUser_Id(userId);
    }

    public Goal createGoal(Long userId, Goal goal) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        goal.setUser(user);
        return goalRepository.save(goal);
    }

    public Goal updateGoal(Long id, Goal goalUpdate) {
        Goal goal = goalRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Goal not found"));

        if (goalUpdate.getCurrentAmount() != null) {
            goal.setCurrentAmount(goalUpdate.getCurrentAmount());
        }
        if (goalUpdate.getStatus() != null) {
            goal.setStatus(goalUpdate.getStatus());
        }

        return goalRepository.save(goal);
    }

    public Map<String, Object> generateGoals(Long userId) {
        List<Map<String, Object>> categorySpending = analyticsService.getCategorySpending(userId);
        List<Map<String, Object>> monthlySpending = analyticsService.getMonthlySpending(userId);

        Map<String, Object> data = new java.util.HashMap<>();
        data.put("category_breakdown", categorySpending);
        data.put("monthly_trend", monthlySpending);

        return aiServiceClient.generateGoals(data);
    }
}
