package com.tripsync.trip;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface TripInvitationRepository extends JpaRepository<TripInvitation, UUID> {
    
    Optional<TripInvitation> findByToken(String token);

    @Query("SELECT ti FROM TripInvitation ti WHERE ti.trip.id = :tripId AND ti.email = :email AND ti.status = 'PENDING'")
    Optional<TripInvitation> findPendingByTripAndEmail(@Param("tripId") UUID tripId, @Param("email") String email);

    long countByTripIdAndStatus(UUID tripId, InvitationStatus status);
}