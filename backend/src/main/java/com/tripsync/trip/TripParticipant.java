package com.tripsync.trip;

import com.tripsync.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "trip_participants", indexes = {
        @Index(name = "idx_trip_participants_trip_id", columnList = "trip_id"),
        @Index(name = "idx_trip_participants_user_id", columnList = "user_id"),
        @Index(name = "idx_trip_participants_role", columnList = "role")
}, uniqueConstraints = @UniqueConstraint(name = "uk_trip_user", columnNames = {"trip_id", "user_id"}))
@Getter
@Setter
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
    @Column(nullable = false)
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

    public ParticipantRole getRole() {
        return role;
    }
}
