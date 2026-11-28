package com.tripsync.common.audit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface ExpenseAuditLogRepository extends JpaRepository<ExpenseAuditLog, UUID> {

    @Query("SELECT eal FROM ExpenseAuditLog eal WHERE eal.expense.id = :expenseId ORDER BY eal.changedAt DESC")
    Page<ExpenseAuditLog> findByExpenseId(@Param("expenseId") UUID expenseId, Pageable pageable);

    @Query("SELECT eal FROM ExpenseAuditLog eal WHERE eal.expense.id = :expenseId AND eal.changedAt BETWEEN :start AND :end ORDER BY eal.changedAt DESC")
    List<ExpenseAuditLog> findByExpenseIdAndDateRange(
            @Param("expenseId") UUID expenseId,
            @Param("start") OffsetDateTime start,
            @Param("end") OffsetDateTime end);
}