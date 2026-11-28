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
@Getter
@Setter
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
}