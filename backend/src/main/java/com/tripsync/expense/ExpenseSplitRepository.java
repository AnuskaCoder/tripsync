package com.tripsync.expense;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ExpenseSplitRepository extends JpaRepository<ExpenseSplit, UUID> {

    @Query("SELECT es FROM ExpenseSplit es WHERE es.expense.id = :expenseId")
    List<ExpenseSplit> findByExpenseId(@Param("expenseId") UUID expenseId);

    @Query("SELECT es FROM ExpenseSplit es WHERE es.expense.id = :expenseId AND es.beneficiaryType = :type AND es.beneficiaryId = :beneficiaryId")
    Optional<ExpenseSplit> findByExpenseAndBeneficiary(
            @Param("expenseId") UUID expenseId,
            @Param("type") BeneficiaryType type,
            @Param("beneficiaryId") UUID beneficiaryId);

    void deleteByExpenseId(UUID expenseId);
}