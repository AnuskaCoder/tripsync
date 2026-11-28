package com.tripsync.trip;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TripParticipantRepository extends JpaRepository<TripParticipant, UUID> {
    
    Optional<TripParticipant> findByTripIdAndUserId(UUID tripId, UUID userId);

    @Query("SELECT tp FROM TripParticipant tp WHERE tp.trip.id = :tripId AND tp.isActive = true")
    List<TripParticipant> findActiveByTripId(@Param("tripId") UUID tripId);

    @Query("SELECT tp FROM TripParticipant tp WHERE tp.trip.id = :tripId AND tp.role IN :roles AND tp.isActive = true")
    List<TripParticipant> findByTripIdAndRoles(@Param("tripId") UUID tripId, @Param("roles") List<ParticipantRole> roles);

    boolean existsByTripIdAndUserIdAndIsActiveTrue(UUID tripId, UUID userId);

    long countByTripIdAndIsActiveTrue(UUID tripId);
}