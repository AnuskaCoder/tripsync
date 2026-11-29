package com.tripsync.family;

import com.tripsync.trip.Trip;
import com.tripsync.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "families", indexes = {
        @Index(name = "idx_families_trip_id", columnList = "trip_id"),
        @Index(name = "idx_families_representative_id", columnList = "representative_id")
})
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Family {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @Column(nullable = false, length = 100)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "representative_id", nullable = false)
    private User representative;

    @OneToMany(mappedBy = "family", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<FamilyMember> members = new HashSet<>();

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final Family value = new Family();
        public Builder trip(Trip v) { value.trip = v; return this; }
        public Builder name(String v) { value.name = v; return this; }
        public Builder representative(User v) { value.representative = v; return this; }
        public Builder members(Set<FamilyMember> v) { value.members = v; return this; }
        public Family build() { return value; }
    }

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public Trip getTrip() { return trip; }
    public void setTrip(Trip value) { trip = value; }
    public String getName() { return name; }
    public void setName(String value) { name = value; }
    public User getRepresentative() { return representative; }
    public void setRepresentative(User value) { representative = value; }
    public Set<FamilyMember> getMembers() { return members; }
    public void setMembers(Set<FamilyMember> value) { members = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime value) { createdAt = value; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime value) { updatedAt = value; }
}
