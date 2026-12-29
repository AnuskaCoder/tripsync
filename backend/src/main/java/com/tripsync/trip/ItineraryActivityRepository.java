package com.tripsync.trip;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ItineraryActivityRepository extends JpaRepository<ItineraryActivity, UUID> {
    List<ItineraryActivity> findByDayIdOrderByOrderIndexAsc(UUID dayId);

    @Query("SELECT a FROM ItineraryActivity a WHERE a.day.itinerary.id = :itineraryId ORDER BY a.day.dayNumber ASC, a.orderIndex ASC")
    List<ItineraryActivity> findByItineraryId(@Param("itineraryId") UUID itineraryId);

    @Query("SELECT a FROM ItineraryActivity a WHERE a.id = :activityId AND a.day.itinerary.id = :itineraryId")
    Optional<ItineraryActivity> findByIdAndItineraryId(@Param("activityId") UUID activityId, @Param("itineraryId") UUID itineraryId);
}
