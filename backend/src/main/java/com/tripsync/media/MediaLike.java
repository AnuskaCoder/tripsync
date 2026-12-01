package com.tripsync.media;

import com.tripsync.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "media_likes", indexes = {
        @Index(name = "idx_media_likes_media_id", columnList = "media_id"),
        @Index(name = "idx_media_likes_user_id", columnList = "user_id")
}, uniqueConstraints = @UniqueConstraint(name = "uk_media_user_like", columnNames = {"media_id", "user_id"}))
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MediaLike {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "media_id", nullable = false)
    private Media media;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    public MediaLike() {}

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final MediaLike value = new MediaLike();
        public Builder media(Media v) { value.media = v; return this; }
        public Builder user(User v) { value.user = v; return this; }
        public MediaLike build() { return value; }
    }

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public Media getMedia() { return media; }
    public void setMedia(Media value) { media = value; }
    public User getUser() { return user; }
    public void setUser(User value) { user = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime value) { createdAt = value; }
}