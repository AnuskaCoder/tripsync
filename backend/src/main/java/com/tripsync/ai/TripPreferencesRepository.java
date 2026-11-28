package com.tripsync.ai;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface TripPreferencesRepository extends JpaRepository<TripPreferences, UUID> {

    @Query("SELECT tp FROM TripPreferences tp WHERE tp.trip.id = :tripId")
    Optional<TripPreferences> findByTripId(@Param("tripId") UUID tripId);
}