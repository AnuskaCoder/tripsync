package com.tripsync.common.audit;

import com.tripsync.expense.Expense;
import com.tripsync.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "expense_audit_logs", indexes = {
        @Index(name = "idx_expense_audit_logs_expense_id", columnList = "expense_id"),
        @Index(name = "idx_expense_audit_logs_changed_at", columnList = "changed_at")
})
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExpenseAuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "expense_id", nullable = false)
    private Expense expense;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "changed_by", nullable = false)
    private User changedBy;

    @Column(name = "field_name", nullable = false, length = 100)
    private String fieldName;

    @Column(name = "old_value", columnDefinition = "TEXT")
    private String oldValue;

    @Column(name = "new_value", columnDefinition = "TEXT")
    private String newValue;

    @CreationTimestamp
    @Column(name = "changed_at", nullable = false, updatable = false)
    private OffsetDateTime changedAt;

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final ExpenseAuditLog value = new ExpenseAuditLog();
        public Builder expense(Expense v) { value.expense = v; return this; }
        public Builder changedBy(User v) { value.changedBy = v; return this; }
        public Builder fieldName(String v) { value.fieldName = v; return this; }
        public Builder oldValue(String v) { value.oldValue = v; return this; }
        public Builder newValue(String v) { value.newValue = v; return this; }
        public ExpenseAuditLog build() { return value; }
    }

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public Expense getExpense() { return expense; }
    public void setExpense(Expense value) { expense = value; }
    public User getChangedBy() { return changedBy; }
    public void setChangedBy(User value) { changedBy = value; }
    public String getFieldName() { return fieldName; }
    public void setFieldName(String value) { fieldName = value; }
    public String getOldValue() { return oldValue; }
    public void setOldValue(String value) { oldValue = value; }
    public String getNewValue() { return newValue; }
    public void setNewValue(String value) { newValue = value; }
    public OffsetDateTime getChangedAt() { return changedAt; }
    public void setChangedAt(OffsetDateTime value) { changedAt = value; }
}
