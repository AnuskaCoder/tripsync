package com.tripsync.ai;

import com.tripsync.trip.Trip;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "ai_recommendations", indexes = {
        @Index(name = "idx_ai_recommendations_trip_id", columnList = "trip_id"),
        @Index(name = "idx_ai_recommendations_type", columnList = "type"),
        @Index(name = "idx_ai_recommendations_status", columnList = "status"),
        @Index(name = "idx_ai_recommendations_created_at", columnList = "created_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiRecommendation {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RecommendationType type;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "impact_estimate_minor")
    private Long impactEstimateMinor;

    @Column(name = "details_json", columnDefinition = "JSONB")
    private String detailsJson;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RecommendationStatus status = RecommendationStatus.ACTIVE;

    @Column(name = "dismissed_at")
    private OffsetDateTime dismissedAt;

    @Column(name = "applied_at")
    private OffsetDateTime appliedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;
}