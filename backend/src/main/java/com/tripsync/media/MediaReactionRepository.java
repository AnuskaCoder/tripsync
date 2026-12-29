package com.tripsync.media;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MediaReactionRepository extends JpaRepository<MediaReaction, UUID> {
    List<MediaReaction> findByMediaId(UUID mediaId);
    List<MediaReaction> findByMediaIdIn(List<UUID> mediaIds);
    Optional<MediaReaction> findByMediaIdAndUserIdAndEmoji(UUID mediaId, UUID userId, String emoji);

    @Query("SELECT r.emoji, COUNT(r) FROM MediaReaction r WHERE r.media.id IN :mediaIds GROUP BY r.emoji")
    List<Object[]> countByEmojiForMedia(@Param("mediaIds") List<UUID> mediaIds);

    long countByMediaId(UUID mediaId);
}
