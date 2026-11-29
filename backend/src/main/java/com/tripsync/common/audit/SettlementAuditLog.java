package com.tripsync.common.audit;

import com.tripsync.settlement.Settlement;
import com.tripsync.settlement.Payment;
import com.tripsync.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "settlement_audit_logs", indexes = {
        @Index(name = "idx_settlement_audit_logs_settlement_id", columnList = "settlement_id"),
        @Index(name = "idx_settlement_audit_logs_payment_id", columnList = "payment_id"),
        @Index(name = "idx_settlement_audit_logs_changed_at", columnList = "changed_at")
})
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SettlementAuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "settlement_id")
    private Settlement settlement;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_id")
    private Payment payment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "changed_by", nullable = false)
    private User changedBy;

    @Column(name = "entity_type", nullable = false, length = 20)
    private String entityType; // SETTLEMENT or PAYMENT

    @Column(name = "field_name", nullable = false, length = 100)
    private String fieldName;

    @Column(name = "old_value", columnDefinition = "TEXT")
    private String oldValue;

    @Column(name = "new_value", columnDefinition = "TEXT")
    private String newValue;

    @CreationTimestamp
    @Column(name = "changed_at", nullable = false, updatable = false)
    private OffsetDateTime changedAt;

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public Settlement getSettlement() { return settlement; }
    public void setSettlement(Settlement value) { settlement = value; }
    public Payment getPayment() { return payment; }
    public void setPayment(Payment value) { payment = value; }
    public User getChangedBy() { return changedBy; }
    public void setChangedBy(User value) { changedBy = value; }
    public String getEntityType() { return entityType; }
    public void setEntityType(String value) { entityType = value; }
    public String getFieldName() { return fieldName; }
    public void setFieldName(String value) { fieldName = value; }
    public String getOldValue() { return oldValue; }
    public void setOldValue(String value) { oldValue = value; }
    public String getNewValue() { return newValue; }
    public void setNewValue(String value) { newValue = value; }
    public OffsetDateTime getChangedAt() { return changedAt; }
    public void setChangedAt(OffsetDateTime value) { changedAt = value; }
}