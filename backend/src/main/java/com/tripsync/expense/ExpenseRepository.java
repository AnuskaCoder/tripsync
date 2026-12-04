package com.tripsync.expense;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ExpenseRepository extends JpaRepository<Expense, UUID> {

    @Query("SELECT e FROM Expense e WHERE e.trip.id = :tripId AND e.deletedAt IS NULL ORDER BY e.expenseDate DESC")
    Page<Expense> findByTripId(@Param("tripId") UUID tripId, Pageable pageable);

    @Query("SELECT e FROM Expense e WHERE e.trip.id = :tripId AND e.expenseDate BETWEEN :start AND :end AND e.deletedAt IS NULL ORDER BY e.expenseDate DESC")
    List<Expense> findByTripIdAndDateRange(
            @Param("tripId") UUID tripId,
            @Param("start") OffsetDateTime start,
            @Param("end") OffsetDateTime end);

    @Query("SELECT e FROM Expense e WHERE e.paidBy.id = :userId AND e.trip.id = :tripId AND e.deletedAt IS NULL")
    List<Expense> findByPaidByAndTrip(@Param("userId") UUID userId, @Param("tripId") UUID tripId);

    @Query("SELECT e FROM Expense e WHERE e.trip.id = :tripId AND e.status = 'CONFIRMED' AND e.deletedAt IS NULL ORDER BY e.expenseDate DESC")
    List<Expense> findConfirmedByTripId(@Param("tripId") UUID tripId);

    @Query("SELECT e FROM Expense e WHERE e.trip.id = :tripId AND e.deletedAt IS NULL ORDER BY e.expenseDate DESC")
    Page<Expense> findRecentByTripId(@Param("tripId") UUID tripId, Pageable pageable);

    Optional<Expense> findByIdAndTripIdAndDeletedAtIsNull(UUID id, UUID tripId);

    long countByTripIdAndDeletedAtIsNull(UUID tripId);

    @Query("SELECT c FROM ExpenseCategory c")
    List<ExpenseCategory> findAllCategories();
}