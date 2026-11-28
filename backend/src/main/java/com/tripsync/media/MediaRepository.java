package com.tripsync.media;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MediaRepository extends JpaRepository<Media, UUID> {

    @Query("SELECT m FROM Media m WHERE m.trip.id = :tripId AND m.deletedAt IS NULL ORDER BY m.createdAt DESC")
    Page<Media> findByTripId(@Param("tripId") UUID tripId, Pageable pageable);

    @Query("SELECT m FROM Media m WHERE m.trip.id = :tripId AND m.uploadedBy.id = :userId AND m.deletedAt IS NULL ORDER BY m.createdAt DESC")
    List<Media> findByTripIdAndUploadedBy(@Param("tripId") UUID tripId, @Param("userId") UUID userId);

    @Query("SELECT m FROM Media m WHERE m.id = :id AND m.trip.id = :tripId AND m.deletedAt IS NULL")
    Optional<Media> findByIdAndTripId(@Param("id") UUID id, @Param("tripId") UUID tripId);

    @Query("SELECT COUNT(m) FROM Media m WHERE m.trip.id = :tripId AND m.deletedAt IS NULL")
    long countByTripId(@Param("tripId") UUID tripId);
}