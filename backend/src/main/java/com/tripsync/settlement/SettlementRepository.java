package com.tripsync.settlement;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SettlementRepository extends JpaRepository<Settlement, UUID> {

    @Query("SELECT s FROM Settlement s WHERE s.trip.id = :tripId AND s.deletedAt IS NULL ORDER BY s.createdAt DESC")
    List<Settlement> findByTripId(@Param("tripId") UUID tripId);

    @Query("SELECT s FROM Settlement s WHERE s.trip.id = :tripId AND s.fromUser.id = :userId AND s.deletedAt IS NULL")
    List<Settlement> findByTripIdAndFromUser(@Param("tripId") UUID tripId, @Param("userId") UUID userId);

    @Query("SELECT s FROM Settlement s WHERE s.trip.id = :tripId AND s.toUser.id = :userId AND s.deletedAt IS NULL")
    List<Settlement> findByTripIdAndToUser(@Param("tripId") UUID tripId, @Param("userId") UUID userId);

    @Query("SELECT s FROM Settlement s WHERE s.trip.id = :tripId AND (s.fromUser.id = :userId OR s.toUser.id = :userId) AND s.deletedAt IS NULL")
    List<Settlement> findByTripIdAndUser(@Param("tripId") UUID tripId, @Param("userId") UUID userId);

    @Query("SELECT s FROM Settlement s WHERE s.trip.id = :tripId AND s.status = :status AND s.deletedAt IS NULL")
    List<Settlement> findByTripIdAndStatus(@Param("tripId") UUID tripId, @Param("status") PaymentStatus status);

    Optional<Settlement> findByIdAndTripIdAndDeletedAtIsNull(UUID id, UUID tripId);

    boolean existsByTripIdAndFromUserIdAndToUserIdAndStatusInAndDeletedAtIsNull(
            UUID tripId, UUID fromUserId, UUID toUserId, List<PaymentStatus> statuses);
}