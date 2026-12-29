package com.tripsync.trip;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ActivityProgressRepository extends JpaRepository<ActivityProgress, UUID> {
    Optional<ActivityProgress> findByActivityIdAndUserId(UUID activityId, UUID userId);

    @Query("SELECT p FROM ActivityProgress p WHERE p.activity.day.itinerary.id = :itineraryId")
    List<ActivityProgress> findByItineraryId(@Param("itineraryId") UUID itineraryId);

    @Query("SELECT p FROM ActivityProgress p WHERE p.activity.id IN :activityIds")
    List<ActivityProgress> findByActivityIdIn(@Param("activityIds") List<UUID> activityIds);

    long countByActivityId(UUID activityId);
}
