package com.tripsync.trip;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TripItineraryRepository extends JpaRepository<TripItinerary, UUID> {

    @Query("SELECT ti FROM TripItinerary ti WHERE ti.trip.id = :tripId ORDER BY ti.version DESC")
    List<TripItinerary> findByTripId(@Param("tripId") UUID tripId);

    @Query("SELECT ti FROM TripItinerary ti WHERE ti.trip.id = :tripId AND ti.isActive = true")
    Optional<TripItinerary> findActiveByTripId(@Param("tripId") UUID tripId);

    @Query("SELECT MAX(ti.version) FROM TripItinerary ti WHERE ti.trip.id = :tripId")
    Optional<Integer> findMaxVersionByTripId(@Param("tripId") UUID tripId);

    Optional<TripItinerary> findByIdAndTripId(UUID id, UUID tripId);
}