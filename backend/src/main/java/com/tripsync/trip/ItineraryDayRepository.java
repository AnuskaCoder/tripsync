package com.tripsync.trip;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ItineraryDayRepository extends JpaRepository<ItineraryDay, UUID> {
    List<ItineraryDay> findByItineraryIdOrderByDayNumberAsc(UUID itineraryId);
    Optional<ItineraryDay> findByIdAndItineraryId(UUID id, UUID itineraryId);
}
