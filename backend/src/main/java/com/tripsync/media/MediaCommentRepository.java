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
public interface MediaCommentRepository extends JpaRepository<MediaComment, UUID> {

    @Query("SELECT mc FROM MediaComment mc WHERE mc.media.id = :mediaId AND mc.deletedAt IS NULL AND mc.parentCommentId IS NULL ORDER BY mc.createdAt ASC")
    Page<MediaComment> findTopLevelByMediaId(@Param("mediaId") UUID mediaId, Pageable pageable);

    @Query("SELECT mc FROM MediaComment mc WHERE mc.media.id = :mediaId AND mc.parentCommentId = :parentId AND mc.deletedAt IS NULL ORDER BY mc.createdAt ASC")
    List<MediaComment> findRepliesByParentId(@Param("mediaId") UUID mediaId, @Param("parentId") UUID parentId);

    @Query("SELECT COUNT(mc) FROM MediaComment mc WHERE mc.media.id = :mediaId AND mc.deletedAt IS NULL")
    long countByMediaId(@Param("mediaId") UUID mediaId);

    Optional<MediaComment> findByIdAndMediaId(@Param("id") UUID id, @Param("mediaId") UUID mediaId);
}