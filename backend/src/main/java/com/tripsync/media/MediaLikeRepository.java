package com.tripsync.media;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface MediaLikeRepository extends JpaRepository<MediaLike, UUID> {

    @Query("SELECT ml FROM MediaLike ml WHERE ml.media.id = :mediaId AND ml.user.id = :userId")
    Optional<MediaLike> findByMediaIdAndUserId(@Param("mediaId") UUID mediaId, @Param("userId") UUID userId);

    @Query("SELECT COUNT(ml) FROM MediaLike ml WHERE ml.media.id = :mediaId")
    long countByMediaId(@Param("mediaId") UUID mediaId);

    @Query("DELETE FROM MediaLike ml WHERE ml.media.id = :mediaId AND ml.user.id = :userId")
    void deleteByMediaIdAndUserId(@Param("mediaId") UUID mediaId, @Param("userId") UUID userId);
}