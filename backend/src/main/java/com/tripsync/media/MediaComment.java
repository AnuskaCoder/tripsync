package com.tripsync.media;

import com.tripsync.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "media_comments", indexes = {
        @Index(name = "idx_media_comments_media_id", columnList = "media_id"),
        @Index(name = "idx_media_comments_user_id", columnList = "user_id"),
        @Index(name = "idx_media_comments_created_at", columnList = "created_at")
})
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MediaComment {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "media_id", nullable = false)
    private Media media;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    @Column(name = "parent_comment_id")
    private UUID parentCommentId; // For nested replies

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @Column(name = "deleted_at")
    private OffsetDateTime deletedAt;

    public MediaComment() {}

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final MediaComment value = new MediaComment();
        public Builder media(Media v) { value.media = v; return this; }
        public Builder user(User v) { value.user = v; return this; }
        public Builder content(String v) { value.content = v; return this; }
        public Builder parentCommentId(UUID v) { value.parentCommentId = v; return this; }
        public MediaComment build() { return value; }
    }

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public Media getMedia() { return media; }
    public void setMedia(Media value) { media = value; }
    public User getUser() { return user; }
    public void setUser(User value) { user = value; }
    public String getContent() { return content; }
    public void setContent(String value) { content = value; }
    public UUID getParentCommentId() { return parentCommentId; }
    public void setParentCommentId(UUID value) { parentCommentId = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime value) { createdAt = value; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime value) { updatedAt = value; }
    public OffsetDateTime getDeletedAt() { return deletedAt; }
    public void setDeletedAt(OffsetDateTime value) { deletedAt = value; }
}