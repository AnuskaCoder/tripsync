package com.tripsync.trip;

import com.tripsync.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "trip_participants", indexes = {
        @Index(name = "idx_trip_participants_trip_id", columnList = "trip_id"),
        @Index(name = "idx_trip_participants_user_id", columnList = "user_id"),
        @Index(name = "idx_trip_participants_role", columnList = "role")
}, uniqueConstraints = @UniqueConstraint(name = "uk_trip_user", columnNames = {"trip_id", "user_id"}))
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TripParticipant {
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
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "participant_role")
    @Builder.Default
    private ParticipantRole role = ParticipantRole.INDIVIDUAL;

    @Column(name = "joined_at", nullable = false)
    @CreationTimestamp
    private OffsetDateTime joinedAt;

    @Column(name = "left_at")
    private OffsetDateTime leftAt;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private boolean isActive = true;

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public Trip getTrip() { return trip; }
    public void setTrip(Trip value) { trip = value; }
    public User getUser() { return user; }
    public void setUser(User value) { user = value; }
    public ParticipantRole getRole() { return role; }
    public void setRole(ParticipantRole value) { role = value; }
    public OffsetDateTime getJoinedAt() { return joinedAt; }
    public void setJoinedAt(OffsetDateTime value) { joinedAt = value; }
    public OffsetDateTime getLeftAt() { return leftAt; }
    public void setLeftAt(OffsetDateTime value) { leftAt = value; }
    public boolean isActive() { return isActive; }
    public void setActive(boolean value) { isActive = value; }
}
