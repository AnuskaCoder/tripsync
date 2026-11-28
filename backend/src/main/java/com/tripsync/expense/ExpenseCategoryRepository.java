package com.tripsync.expense;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ExpenseCategoryRepository extends JpaRepository<ExpenseCategory, UUID> {

    @Query("SELECT ec FROM ExpenseCategory ec WHERE ec.isSystem = true ORDER BY ec.sortOrder")
    List<ExpenseCategory> findSystemCategories();

    @Query("SELECT ec FROM ExpenseCategory ec WHERE ec.isSystem = false ORDER BY ec.name")
    List<ExpenseCategory> findCustomCategories();

    Optional<ExpenseCategory> findByName(String name);
}