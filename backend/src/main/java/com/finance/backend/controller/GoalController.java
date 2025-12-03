package com.finance.backend.controller;

import com.finance.backend.model.Goal;
import com.finance.backend.service.GoalService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/goals")
@CrossOrigin(origins = "*")
public class GoalController {

    @Autowired
    private GoalService goalService;

    @GetMapping
    public ResponseEntity<List<Goal>> getUserGoals(@RequestParam("userId") Long userId) {
        return ResponseEntity.ok(goalService.getUserGoals(userId));
    }

    @PostMapping
    public ResponseEntity<Goal> createGoal(@RequestParam("userId") Long userId, @RequestBody Goal goal) {
        return ResponseEntity.ok(goalService.createGoal(userId, goal));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Goal> updateGoal(@PathVariable Long id, @RequestBody Goal goal) {
        return ResponseEntity.ok(goalService.updateGoal(id, goal));
    }

    @PostMapping("/generate")
    public ResponseEntity<Map<String, Object>> generateGoals(@RequestParam("userId") Long userId) {
        return ResponseEntity.ok(goalService.generateGoals(userId));
    }
}
