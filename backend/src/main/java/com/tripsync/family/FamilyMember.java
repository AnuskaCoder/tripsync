package com.tripsync.family;

import com.tripsync.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "family_members", indexes = {
        @Index(name = "idx_family_members_family_id", columnList = "family_id"),
        @Index(name = "idx_family_members_user_id", columnList = "user_id")
}, uniqueConstraints = @UniqueConstraint(name = "uk_family_user", columnNames = {"family_id", "user_id"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FamilyMember {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "family_id", nullable = false)
    private Family family;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(length = 50)
    private String relation;

    @Column(name = "is_adult", nullable = false)
    @Builder.Default
    private boolean isAdult = true;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;
}