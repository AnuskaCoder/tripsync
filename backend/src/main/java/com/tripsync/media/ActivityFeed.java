package com.tripsync.media;

import com.tripsync.trip.Trip;
import com.tripsync.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "activity_feed", indexes = {
        @Index(name = "idx_activity_feed_trip_id", columnList = "trip_id"),
        @Index(name = "idx_activity_feed_user_id", columnList = "user_id"),
        @Index(name = "idx_activity_feed_type", columnList = "type"),
        @Index(name = "idx_activity_feed_created_at", columnList = "created_at"),
        @Index(name = "idx_activity_feed_reference", columnList = "reference_type,reference_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ActivityFeed {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ActivityType type;

    @Column(columnDefinition = "TEXT")
    private String message;

    @Column(name = "reference_type", length = 50)
    private String referenceType; // MEDIA, EXPENSE, SETTLEMENT, etc.

    @Column(name = "reference_id")
    private UUID referenceId;

    @Column(name = "metadata_json", columnDefinition = "JSONB")
    private String metadataJson;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;
}