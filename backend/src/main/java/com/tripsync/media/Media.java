package com.tripsync.media;

import com.tripsync.trip.Trip;
import com.tripsync.user.User;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "media", indexes = {
        @Index(name = "idx_media_trip_id", columnList = "trip_id"),
        @Index(name = "idx_media_uploaded_by", columnList = "uploaded_by"),
        @Index(name = "idx_media_created_at", columnList = "created_at"),
        @Index(name = "idx_media_file_type", columnList = "file_type")
})
public class Media {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "uploaded_by", nullable = false)
    private User uploadedBy;

    @Column(name = "file_url", nullable = false, length = 500)
    private String fileUrl;

    @Column(name = "thumbnail_url", length = 500)
    private String thumbnailUrl;

    @Column(name = "file_type", nullable = false, length = 50)
    private String fileType; // image/jpeg, video/mp4, etc.

    @Column(name = "file_size", nullable = false)
    private Long fileSize;

    @Column(columnDefinition = "TEXT")
    private String caption;

    @Column(name = "taken_at")
    private OffsetDateTime takenAt;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @Column(name = "likes_count", nullable = false)
    private Integer likesCount = 0;

    @Column(name = "comments_count", nullable = false)
    private Integer commentsCount = 0;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @Column(name = "deleted_at")
    private OffsetDateTime deletedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "album_id")
    private MediaAlbum album;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "activity_id")
    private com.tripsync.trip.ItineraryActivity activity;

    // Transient fields for UI
    @Transient
    private Boolean liked = false;

    public Media() {}

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final Media value = new Media();
        public Builder trip(Trip v) { value.trip = v; return this; }
        public Builder uploadedBy(User v) { value.uploadedBy = v; return this; }
        public Builder fileUrl(String v) { value.fileUrl = v; return this; }
        public Builder thumbnailUrl(String v) { value.thumbnailUrl = v; return this; }
        public Builder fileType(String v) { value.fileType = v; return this; }
        public Builder fileSize(Long v) { value.fileSize = v; return this; }
        public Builder caption(String v) { value.caption = v; return this; }
        public Builder takenAt(OffsetDateTime v) { value.takenAt = v; return this; }
        public Builder latitude(Double v) { value.latitude = v; return this; }
        public Builder longitude(Double v) { value.longitude = v; return this; }
        public Builder album(MediaAlbum v) { value.album = v; return this; }
        public Builder activity(com.tripsync.trip.ItineraryActivity v) { value.activity = v; return this; }
        public Media build() { return value; }
    }

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public Trip getTrip() { return trip; }
    public void setTrip(Trip value) { trip = value; }
    public User getUploadedBy() { return uploadedBy; }
    public void setUploadedBy(User value) { uploadedBy = value; }
    public String getFileUrl() { return fileUrl; }
    public void setFileUrl(String value) { fileUrl = value; }
    public String getThumbnailUrl() { return thumbnailUrl; }
    public void setThumbnailUrl(String value) { thumbnailUrl = value; }
    public String getFileType() { return fileType; }
    public void setFileType(String value) { fileType = value; }
    public Long getFileSize() { return fileSize; }
    public void setFileSize(Long value) { fileSize = value; }
    public String getCaption() { return caption; }
    public void setCaption(String value) { caption = value; }
    public OffsetDateTime getTakenAt() { return takenAt; }
    public void setTakenAt(OffsetDateTime value) { takenAt = value; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double value) { latitude = value; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double value) { longitude = value; }
    public Integer getLikesCount() { return likesCount; }
    public void setLikesCount(Integer value) { likesCount = value; }
    public Integer getCommentsCount() { return commentsCount; }
    public void setCommentsCount(Integer value) { commentsCount = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime value) { createdAt = value; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime value) { updatedAt = value; }
    public OffsetDateTime getDeletedAt() { return deletedAt; }
    public void setDeletedAt(OffsetDateTime value) { deletedAt = value; }
    public Boolean getLiked() { return liked; }
    public void setLiked(Boolean value) { liked = value; }
    public MediaAlbum getAlbum() { return album; }
    public void setAlbum(MediaAlbum value) { album = value; }
    public com.tripsync.trip.ItineraryActivity getActivity() { return activity; }
    public void setActivity(com.tripsync.trip.ItineraryActivity value) { activity = value; }
}