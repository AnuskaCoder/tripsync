package com.tripsync.expense;

import com.tripsync.family.Family;
import com.tripsync.trip.TripParticipant;
import com.tripsync.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "expense_splits", indexes = {
        @Index(name = "idx_expense_splits_expense_id", columnList = "expense_id"),
        @Index(name = "idx_expense_splits_beneficiary", columnList = "beneficiary_type,beneficiary_id")
})
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExpenseSplit {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "expense_id", nullable = false)
    private Expense expense;

    @Enumerated(EnumType.STRING)
    @Column(name = "beneficiary_type", nullable = false)
    private BeneficiaryType beneficiaryType;

    @Column(name = "beneficiary_id", nullable = false)
    private UUID beneficiaryId;

    @Column(name = "amount_minor", nullable = false)
    private Long amountMinor;

    private BigDecimal weight;

    private BigDecimal percentage;

    @Column(name = "is_excluded", nullable = false)
    @Builder.Default
    private boolean isExcluded = false;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final ExpenseSplit value = new ExpenseSplit();
        public Builder expense(Expense v) { value.expense = v; return this; }
        public Builder beneficiaryType(BeneficiaryType v) { value.beneficiaryType = v; return this; }
        public Builder beneficiaryId(UUID v) { value.beneficiaryId = v; return this; }
        public Builder amountMinor(Long v) { value.amountMinor = v; return this; }
        public Builder weight(BigDecimal v) { value.weight = v; return this; }
        public Builder percentage(BigDecimal v) { value.percentage = v; return this; }
        public Builder isExcluded(boolean v) { value.isExcluded = v; return this; }
        public ExpenseSplit build() { return value; }
    }

    // Helper methods for accessing beneficiary
    public User getBeneficiaryUser() {
        if (beneficiaryType == BeneficiaryType.USER) {
            // This would be set via a transient field or fetched separately
            return null;
        }
        return null;
    }

    public Family getBeneficiaryFamily() {
        if (beneficiaryType == BeneficiaryType.FAMILY) {
            // This would be set via a transient field or fetched separately
            return null;
        }
        return null;
    }

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public Expense getExpense() { return expense; }
    public void setExpense(Expense value) { expense = value; }
    public BeneficiaryType getBeneficiaryType() { return beneficiaryType; }
    public void setBeneficiaryType(BeneficiaryType value) { beneficiaryType = value; }
    public UUID getBeneficiaryId() { return beneficiaryId; }
    public void setBeneficiaryId(UUID value) { beneficiaryId = value; }
    public Long getAmountMinor() { return amountMinor; }
    public void setAmountMinor(Long value) { amountMinor = value; }
    public BigDecimal getWeight() { return weight; }
    public void setWeight(BigDecimal value) { weight = value; }
    public BigDecimal getPercentage() { return percentage; }
    public void setPercentage(BigDecimal value) { percentage = value; }
    public boolean isExcluded() { return isExcluded; }
    public void setExcluded(boolean value) { isExcluded = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime value) { createdAt = value; }
}
