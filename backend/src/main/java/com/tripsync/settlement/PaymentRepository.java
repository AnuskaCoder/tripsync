package com.tripsync.settlement;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, UUID> {

    @Query("SELECT p FROM Payment p WHERE p.trip.id = :tripId AND p.deletedAt IS NULL ORDER BY p.paymentDate DESC")
    List<Payment> findByTripId(@Param("tripId") UUID tripId);

    @Query("SELECT p FROM Payment p WHERE p.trip.id = :tripId AND p.sender.id = :userId AND p.deletedAt IS NULL")
    List<Payment> findByTripIdAndSender(@Param("tripId") UUID tripId, @Param("userId") UUID userId);

    @Query("SELECT p FROM Payment p WHERE p.trip.id = :tripId AND p.receiver.id = :userId AND p.deletedAt IS NULL")
    List<Payment> findByTripIdAndReceiver(@Param("tripId") UUID tripId, @Param("userId") UUID userId);

    @Query("SELECT p FROM Payment p WHERE p.trip.id = :tripId AND p.status = :status AND p.deletedAt IS NULL")
    List<Payment> findByTripIdAndStatus(@Param("tripId") UUID tripId, @Param("status") PaymentStatus status);

    @Query("SELECT p FROM Payment p WHERE p.idempotencyKey = :key")
    Optional<Payment> findByIdempotencyKey(@Param("key") String key);

    @Query("SELECT p FROM Payment p WHERE p.upiRefId = :upiRefId")
    Optional<Payment> findByUpiRefId(@Param("upiRefId") String upiRefId);

    @Query("SELECT p FROM Payment p WHERE p.upiTransactionId = :upiTransactionId")
    Optional<Payment> findByUpiTransactionId(@Param("upiTransactionId") String upiTransactionId);

    Optional<Payment> findByIdAndTripIdAndDeletedAtIsNull(UUID id, UUID tripId);

    long countByTripIdAndStatusAndDeletedAtIsNull(UUID tripId, PaymentStatus status);
}