package com.tripsync.ai;

import com.tripsync.trip.Trip;
import jakarta.persistence.*;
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

    public AiRecommendation() {}

    public AiRecommendation(UUID id, Trip trip, RecommendationType type, String title,
                             String description, Long impactEstimateMinor, String detailsJson,
                             RecommendationStatus status, OffsetDateTime dismissedAt,
                             OffsetDateTime appliedAt, OffsetDateTime createdAt,
                             OffsetDateTime updatedAt) {
        this.id = id;
        this.trip = trip;
        this.type = type;
        this.title = title;
        this.description = description;
        this.impactEstimateMinor = impactEstimateMinor;
        this.detailsJson = detailsJson;
        this.status = status;
        this.dismissedAt = dismissedAt;
        this.appliedAt = appliedAt;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public UUID getId() { return id; }
    public Trip getTrip() { return trip; }
    public RecommendationType getType() { return type; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public Long getImpactEstimateMinor() { return impactEstimateMinor; }
    public String getDetailsJson() { return detailsJson; }
    public RecommendationStatus getStatus() { return status; }
    public void setStatus(RecommendationStatus status) { this.status = status; }
    public void setDismissedAt(OffsetDateTime dismissedAt) { this.dismissedAt = dismissedAt; }
    public void setAppliedAt(OffsetDateTime appliedAt) { this.appliedAt = appliedAt; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private UUID id;
        private Trip trip;
        private RecommendationType type;
        private String title;
        private String description;
        private Long impactEstimateMinor;
        private String detailsJson;
        private RecommendationStatus status = RecommendationStatus.ACTIVE;
        private OffsetDateTime dismissedAt;
        private OffsetDateTime appliedAt;
        private OffsetDateTime createdAt;
        private OffsetDateTime updatedAt;

        public Builder id(UUID id) { this.id = id; return this; }
        public Builder trip(Trip trip) { this.trip = trip; return this; }
        public Builder type(RecommendationType type) { this.type = type; return this; }
        public Builder title(String title) { this.title = title; return this; }
        public Builder description(String description) { this.description = description; return this; }
        public Builder impactEstimateMinor(Long value) { this.impactEstimateMinor = value; return this; }
        public Builder detailsJson(String value) { this.detailsJson = value; return this; }
        public Builder status(RecommendationStatus value) { this.status = value; return this; }
        public Builder dismissedAt(OffsetDateTime value) { this.dismissedAt = value; return this; }
        public Builder appliedAt(OffsetDateTime value) { this.appliedAt = value; return this; }
        public Builder createdAt(OffsetDateTime value) { this.createdAt = value; return this; }
        public Builder updatedAt(OffsetDateTime value) { this.updatedAt = value; return this; }
        public AiRecommendation build() {
            return new AiRecommendation(id, trip, type, title, description, impactEstimateMinor,
                    detailsJson, status, dismissedAt, appliedAt, createdAt, updatedAt);
        }
    }
}
