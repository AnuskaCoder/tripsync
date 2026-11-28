package com.tripsync.ai;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AiRecommendationRepository extends JpaRepository<AiRecommendation, UUID> {

    @Query("SELECT ar FROM AiRecommendation ar WHERE ar.trip.id = :tripId AND ar.status = :status ORDER BY ar.createdAt DESC")
    List<AiRecommendation> findByTripIdAndStatus(@Param("tripId") UUID tripId, @Param("status") RecommendationStatus status);

    @Query("SELECT ar FROM AiRecommendation ar WHERE ar.trip.id = :tripId ORDER BY ar.createdAt DESC")
    List<AiRecommendation> findByTripId(@Param("tripId") UUID tripId);

    @Query("SELECT ar FROM AiRecommendation ar WHERE ar.trip.id = :tripId AND ar.type = :type AND ar.status = :status")
    List<AiRecommendation> findByTripIdAndTypeAndStatus(
            @Param("tripId") UUID tripId,
            @Param("type") RecommendationType type,
            @Param("status") RecommendationStatus status);

    Optional<AiRecommendation> findByIdAndTripId(UUID id, UUID tripId);
}