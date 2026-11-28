package com.tripsync.ai;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AiConversationRepository extends JpaRepository<AiConversation, UUID> {

    @Query("SELECT ac FROM AiConversation ac WHERE ac.trip.id = :tripId AND ac.user.id = :userId")
    Optional<AiConversation> findByTripIdAndUserId(@Param("tripId") UUID tripId, @Param("userId") UUID userId);

    @Query("SELECT ac FROM AiConversation ac WHERE ac.trip.id = :tripId ORDER BY ac.updatedAt DESC")
    List<AiConversation> findByTripId(@Param("tripId") UUID tripId);
}