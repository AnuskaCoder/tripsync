package com.tripsync.trip;

import com.tripsync.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "activity_progress", indexes = {
        @Index(name = "idx_activity_progress_activity_id", columnList = "activity_id"),
        @Index(name = "idx_activity_progress_user_id", columnList = "user_id")
})
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ActivityProgress {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "activity_id", nullable = false)
    private ItineraryActivity activity;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ActivityStatus status = ActivityStatus.PLANNED;

    @Column(name = "actual_start")
    private OffsetDateTime actualStart;

    @Column(name = "actual_end")
    private OffsetDateTime actualEnd;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public ItineraryActivity getActivity() { return activity; }
    public void setActivity(ItineraryActivity value) { activity = value; }
    public User getUser() { return user; }
    public void setUser(User value) { user = value; }
    public ActivityStatus getStatus() { return status; }
    public void setStatus(ActivityStatus value) { status = value; }
    public OffsetDateTime getActualStart() { return actualStart; }
    public void setActualStart(OffsetDateTime value) { actualStart = value; }
    public OffsetDateTime getActualEnd() { return actualEnd; }
    public void setActualEnd(OffsetDateTime value) { actualEnd = value; }
    public String getNotes() { return notes; }
    public void setNotes(String value) { notes = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime value) { createdAt = value; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime value) { updatedAt = value; }
}