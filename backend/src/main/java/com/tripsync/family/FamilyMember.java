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
@NoArgsConstructor
@AllArgsConstructor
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
    private boolean isAdult = true;

    @Column(name = "expense_weight", nullable = false)
    private java.math.BigDecimal expenseWeight = java.math.BigDecimal.ONE;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final FamilyMember value = new FamilyMember();
        public Builder family(Family v){value.family=v;return this;} public Builder user(User v){value.user=v;return this;}
        public Builder relation(String v){value.relation=v;return this;} public Builder isAdult(boolean v){value.isAdult=v;return this;}
        public Builder expenseWeight(java.math.BigDecimal v){value.expenseWeight=v;return this;}
        public FamilyMember build(){return value;}
    }

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public Family getFamily() { return family; }
    public void setFamily(Family value) { family = value; }
    public User getUser() { return user; }
    public void setUser(User value) { user = value; }
    public String getRelation() { return relation; }
    public void setRelation(String value) { relation = value; }
    public boolean isAdult() { return isAdult; }
    public boolean getIsAdult() { return isAdult; }
    public void setAdult(boolean value) { isAdult = value; }
    public java.math.BigDecimal getExpenseWeight() { return expenseWeight; }
    public void setExpenseWeight(java.math.BigDecimal value) { expenseWeight = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime value) { createdAt = value; }
}
