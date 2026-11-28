package com.tripsync.family;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface FamilyRepository extends JpaRepository<Family, UUID> {
    
    @Query("SELECT f FROM Family f WHERE f.trip.id = :tripId")
    List<Family> findByTripId(@Param("tripId") UUID tripId);

    Optional<Family> findByTripIdAndName(@Param("tripId") UUID tripId, @Param("name") String name);
}