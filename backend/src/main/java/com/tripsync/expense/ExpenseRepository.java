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

    @Query("""
            SELECT e FROM Expense e
            WHERE e.trip.id = :tripId AND e.deletedAt IS NULL
              AND (:query IS NULL OR LOWER(e.title) LIKE LOWER(CONCAT('%', :query, '%'))
                   OR LOWER(e.description) LIKE LOWER(CONCAT('%', :query, '%')))
              AND (:categoryId IS NULL OR e.category.id = :categoryId)
              AND (:paidById IS NULL OR e.paidBy.id = :paidById)
              AND (:minAmount IS NULL OR e.amountMinor >= :minAmount)
              AND (:maxAmount IS NULL OR e.amountMinor <= :maxAmount)
              AND (:start IS NULL OR e.expenseDate >= :start)
              AND (:end IS NULL OR e.expenseDate <= :end)
            ORDER BY e.expenseDate DESC
            """)
    Page<Expense> searchByTripId(@Param("tripId") UUID tripId,
                                 @Param("query") String query,
                                 @Param("categoryId") UUID categoryId,
                                 @Param("paidById") UUID paidById,
                                 @Param("minAmount") Long minAmount,
                                 @Param("maxAmount") Long maxAmount,
                                 @Param("start") OffsetDateTime start,
                                 @Param("end") OffsetDateTime end,
                                 Pageable pageable);
}