package com.tripsync.trip;

import com.tripsync.user.User;
import com.tripsync.family.Family;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "trip_invitations", indexes = {
        @Index(name = "idx_trip_invitations_trip_id", columnList = "trip_id"),
        @Index(name = "idx_trip_invitations_token", columnList = "token", unique = true),
        @Index(name = "idx_trip_invitations_email", columnList = "email"),
        @Index(name = "idx_trip_invitations_status", columnList = "status")
})
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TripInvitation {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invited_by", nullable = false)
    private User invitedBy;

    @Column(nullable = false, length = 255)
    private String email;

    @Column(nullable = false, unique = true, length = 255)
    private String token;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private ParticipantRole role = ParticipantRole.INDIVIDUAL;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "family_id")
    private Family family;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private InvitationStatus status = InvitationStatus.PENDING;

    @Column(name = "expires_at", nullable = false)
    private OffsetDateTime expiresAt;

    @Column(name = "accepted_at")
    private OffsetDateTime acceptedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public Trip getTrip() { return trip; }
    public void setTrip(Trip value) { trip = value; }
    public User getInvitedBy() { return invitedBy; }
    public void setInvitedBy(User value) { invitedBy = value; }
    public String getEmail() { return email; }
    public void setEmail(String value) { email = value; }
    public String getToken() { return token; }
    public void setToken(String value) { token = value; }
    public ParticipantRole getRole() { return role; }
    public void setRole(ParticipantRole value) { role = value; }
    public Family getFamily() { return family; }
    public void setFamily(Family value) { family = value; }
    public InvitationStatus getStatus() { return status; }
    public void setStatus(InvitationStatus value) { status = value; }
    public OffsetDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(OffsetDateTime value) { expiresAt = value; }
    public OffsetDateTime getAcceptedAt() { return acceptedAt; }
    public void setAcceptedAt(OffsetDateTime value) { acceptedAt = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime value) { createdAt = value; }

    public boolean isExpired() {
        return OffsetDateTime.now().isAfter(expiresAt);
    }

    public boolean isPending() {
        return status == InvitationStatus.PENDING && !isExpired();
    }
}