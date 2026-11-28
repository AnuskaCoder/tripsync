package com.tripsync.media;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface ActivityFeedRepository extends JpaRepository<ActivityFeed, UUID> {

    @Query("SELECT af FROM ActivityFeed af WHERE af.trip.id = :tripId ORDER BY af.createdAt DESC")
    Page<ActivityFeed> findByTripId(@Param("tripId") UUID tripId, Pageable pageable);

    @Query("SELECT af FROM ActivityFeed af WHERE af.trip.id = :tripId AND af.createdAt BETWEEN :start AND :end ORDER BY af.createdAt DESC")
    List<ActivityFeed> findByTripIdAndDateRange(
            @Param("tripId") UUID tripId,
            @Param("start") OffsetDateTime start,
            @Param("end") OffsetDateTime end);

    @Query("SELECT af FROM ActivityFeed af WHERE af.trip.id = :tripId AND af.type IN :types ORDER BY af.createdAt DESC")
    Page<ActivityFeed> findByTripIdAndTypes(@Param("tripId") UUID tripId, @Param("types") List<ActivityType> types, Pageable pageable);

    long countByTripId(@Param("tripId") UUID tripId);
}