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
public interface SettlementAuditLogRepository extends JpaRepository<SettlementAuditLog, UUID> {

    @Query("SELECT sal FROM SettlementAuditLog sal WHERE sal.settlement.id = :settlementId ORDER BY sal.changedAt DESC")
    Page<SettlementAuditLog> findBySettlementId(@Param("settlementId") UUID settlementId, Pageable pageable);

    @Query("SELECT sal FROM SettlementAuditLog sal WHERE sal.payment.id = :paymentId ORDER BY sal.changedAt DESC")
    Page<SettlementAuditLog> findByPaymentId(@Param("paymentId") UUID paymentId, Pageable pageable);

    @Query("SELECT sal FROM SettlementAuditLog sal WHERE sal.changedAt BETWEEN :start AND :end ORDER BY sal.changedAt DESC")
    List<SettlementAuditLog> findByDateRange(
            @Param("start") OffsetDateTime start,
            @Param("end") OffsetDateTime end);

    @Query("""
            SELECT sal FROM SettlementAuditLog sal
            LEFT JOIN sal.settlement s
            LEFT JOIN sal.payment p
            LEFT JOIN FETCH sal.changedBy
            WHERE (s IS NOT NULL AND s.trip.id = :tripId)
               OR (p IS NOT NULL AND p.trip.id = :tripId)
            ORDER BY sal.changedAt DESC
            """)
    List<SettlementAuditLog> findByTripId(@Param("tripId") UUID tripId);
}