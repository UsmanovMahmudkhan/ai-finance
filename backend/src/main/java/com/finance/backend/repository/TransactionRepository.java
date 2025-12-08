package com.finance.backend.repository;

import com.finance.backend.model.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Map;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    @Query("SELECT t.transactionDate as date, SUM(t.totalAmount) as total FROM Transaction t WHERE t.receipt.user.id = :userId GROUP BY t.transactionDate ORDER BY t.transactionDate")
    List<Map<String, Object>> findDailySpending(@Param("userId") Long userId);

    @Query("SELECT FUNCTION('to_char', t.transactionDate, 'YYYY-MM') as month, SUM(t.totalAmount) as total FROM Transaction t WHERE t.receipt.user.id = :userId GROUP BY FUNCTION('to_char', t.transactionDate, 'YYYY-MM') ORDER BY month")
    List<Map<String, Object>> findMonthlySpending(@Param("userId") Long userId);

    @Query("SELECT FUNCTION('to_char', t.transactionDate, 'YYYY') as year, SUM(t.totalAmount) as total FROM Transaction t WHERE t.receipt.user.id = :userId GROUP BY FUNCTION('to_char', t.transactionDate, 'YYYY') ORDER BY year")
    List<Map<String, Object>> findYearlySpending(@Param("userId") Long userId);

    @Query("SELECT i.category as category, SUM(i.unitPrice * i.quantity) as total FROM Item i WHERE i.transaction.receipt.user.id = :userId GROUP BY i.category")
    List<Map<String, Object>> findCategorySpending(@Param("userId") Long userId);

    @Query("SELECT FUNCTION('to_char', t.transactionDate, 'YYYY-MM') as month, i.category as category, SUM(i.unitPrice * i.quantity) as total FROM Item i JOIN i.transaction t WHERE t.receipt.user.id = :userId GROUP BY FUNCTION('to_char', t.transactionDate, 'YYYY-MM'), i.category ORDER BY month, i.category")
    List<Map<String, Object>> findCategorySpendingByMonth(@Param("userId") Long userId);

    @Query("SELECT FUNCTION('to_char', t.transactionDate, 'YYYY-MM') as month, i.category as category, SUM(i.unitPrice * i.quantity) as total FROM Item i JOIN i.transaction t WHERE t.receipt.user.id = :userId AND i.category = :category GROUP BY FUNCTION('to_char', t.transactionDate, 'YYYY-MM'), i.category ORDER BY month")
    List<Map<String, Object>> findCategoryTrend(@Param("userId") Long userId, @Param("category") String category);

    @Query("SELECT t FROM Transaction t WHERE t.receipt.user.id = :userId ORDER BY t.transactionDate DESC")
    List<Transaction> findAllByUserId(@Param("userId") Long userId);

    @Query("SELECT i.category as category, SUM(i.unitPrice * i.quantity) as total FROM Item i JOIN i.transaction t WHERE t.receipt.user.id = :userId AND FUNCTION('to_char', t.transactionDate, 'YYYY-MM') = :month GROUP BY i.category")
    List<Map<String, Object>> findCategorySpendingForMonth(@Param("userId") Long userId, @Param("month") String month);
}
