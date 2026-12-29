package com.tripsync.trip;

import com.tripsync.common.TripStatus;
import com.tripsync.family.Family;
import com.tripsync.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "trips", indexes = {
        @Index(name = "idx_trips_creator_id", columnList = "creator_id"),
        @Index(name = "idx_trips_status", columnList = "status"),
        @Index(name = "idx_trips_dates", columnList = "start_date,end_date")
})
@EntityListeners(AuditingEntityListener.class)
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Trip {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creator_id", nullable = false)
    private User creator;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "destination", nullable = false, length = 255)
    private String destination;

    @Column(name = "start_date", nullable = false)
    private java.time.LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private java.time.LocalDate endDate;

    @Column(nullable = false, length = 3)
    @Builder.Default
    private String currency = "INR";

    @Column(name = "estimated_budget_minor")
    private Long estimatedBudgetMinor;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "trip_status")
    @Builder.Default
    private TripStatus status = TripStatus.DRAFT;

    @Column(name = "cover_image_url", length = 500)
    private String coverImageUrl;

    @Column(length = 50)
    @Builder.Default
    private String timezone = "UTC";

    @OneToMany(mappedBy = "trip", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<TripParticipant> participants = new HashSet<>();

    @OneToMany(mappedBy = "trip", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<Family> families = new HashSet<>();

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @Column(name = "archived_at")
    private OffsetDateTime archivedAt;

    @Column(name = "share_enabled", nullable = false)
    @Builder.Default
    private boolean shareEnabled = false;

    @Column(name = "share_token", length = 255)
    private String shareToken;

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public User getCreator() { return creator; }
    public void setCreator(User value) { creator = value; }
    public String getTitle() { return title; }
    public void setTitle(String value) { title = value; }
    public String getDescription() { return description; }
    public void setDescription(String value) { description = value; }
    public String getDestination() { return destination; }
    public void setDestination(String value) { destination = value; }
    public java.time.LocalDate getStartDate() { return startDate; }
    public void setStartDate(java.time.LocalDate value) { startDate = value; }
    public java.time.LocalDate getEndDate() { return endDate; }
    public void setEndDate(java.time.LocalDate value) { endDate = value; }
    public String getCurrency() { return currency; }
    public void setCurrency(String value) { currency = value; }
    public TripStatus getStatus() { return status; }
    public void setStatus(TripStatus value) { status = value; }
    public String getCoverImageUrl() { return coverImageUrl; }
    public void setCoverImageUrl(String value) { coverImageUrl = value; }
    public String getTimezone() { return timezone; }
    public void setTimezone(String value) { timezone = value; }
    public Long getEstimatedBudgetMinor() { return estimatedBudgetMinor; }
    public void setEstimatedBudgetMinor(Long value) { estimatedBudgetMinor = value; }
    public Set<TripParticipant> getParticipants() { return participants; }
    public Set<Family> getFamilies() { return families; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public OffsetDateTime getArchivedAt() { return archivedAt; }
    public void setArchivedAt(OffsetDateTime value) { archivedAt = value; }
    public boolean isShareEnabled() { return shareEnabled; }
    public void setShareEnabled(boolean value) { shareEnabled = value; }
    public String getShareToken() { return shareToken; }
    public void setShareToken(String value) { shareToken = value; }
}
