package com.tripsync.trip;

import com.tripsync.common.TripStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TripRepository extends JpaRepository<Trip, UUID> {
    
    @Query("SELECT t FROM Trip t WHERE t.creator.id = :userId ORDER BY t.createdAt DESC")
    Page<Trip> findByCreatorId(@Param("userId") UUID userId, Pageable pageable);

    @Query("""
        SELECT t FROM Trip t 
        JOIN t.participants p 
        WHERE p.user.id = :userId AND p.isActive = true 
        ORDER BY t.createdAt DESC
        """)
    Page<Trip> findByParticipantId(@Param("userId") UUID userId, Pageable pageable);

    @Query("""
        SELECT t FROM Trip t 
        WHERE t.creator.id = :userId OR t.id IN (
            SELECT tp.trip.id FROM TripParticipant tp WHERE tp.user.id = :userId AND tp.isActive = true
        )
        ORDER BY t.createdAt DESC
        """)
    Page<Trip> findAllForUser(@Param("userId") UUID userId, Pageable pageable);

    Optional<Trip> findByIdAndCreatorId(UUID tripId, UUID creatorId);

    List<Trip> findByStatus(TripStatus status);

    List<Trip> findByStartDateBetween(LocalDate start, LocalDate end);

    Optional<Trip> findByShareTokenAndShareEnabledTrue(String shareToken);
}