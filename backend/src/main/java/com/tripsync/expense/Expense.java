package com.tripsync.expense;

import com.tripsync.trip.Trip;
import com.tripsync.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "expenses", indexes = {
        @Index(name = "idx_expenses_trip_id", columnList = "trip_id"),
        @Index(name = "idx_expenses_paid_by", columnList = "paid_by"),
        @Index(name = "idx_expenses_category_id", columnList = "category_id"),
        @Index(name = "idx_expenses_expense_date", columnList = "expense_date"),
        @Index(name = "idx_expenses_status", columnList = "status")
})
@EntityListeners(AuditingEntityListener.class)
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Expense {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(name = "amount_minor", nullable = false)
    private Long amountMinor;

    @Column(nullable = false, length = 3)
    @Builder.Default
    private String currency = "INR";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    private ExpenseCategory category;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "expense_date", nullable = false)
    private OffsetDateTime expenseDate;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paid_by", nullable = false)
    private User paidBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @Enumerated(EnumType.STRING)
    @Column(name = "split_method", nullable = false)
    @Builder.Default
    private SplitMethod splitMethod = SplitMethod.EQUAL_INDIVIDUAL;

    @Column(name = "receipt_url", length = 500)
    private String receiptUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private ExpenseStatus status = ExpenseStatus.CONFIRMED;

    @OneToMany(mappedBy = "expense", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<ExpenseSplit> splits = new HashSet<>();

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @Column(name = "deleted_at")
    private OffsetDateTime deletedAt;

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public Trip getTrip() { return trip; }
    public void setTrip(Trip value) { trip = value; }
    public String getTitle() { return title; }
    public void setTitle(String value) { title = value; }
    public Long getAmountMinor() { return amountMinor; }
    public void setAmountMinor(Long value) { amountMinor = value; }
    public String getCurrency() { return currency; }
    public void setCurrency(String value) { currency = value; }
    public ExpenseCategory getCategory() { return category; }
    public void setCategory(ExpenseCategory value) { category = value; }
    public String getDescription() { return description; }
    public void setDescription(String value) { description = value; }
    public OffsetDateTime getExpenseDate() { return expenseDate; }
    public void setExpenseDate(OffsetDateTime value) { expenseDate = value; }
    public User getPaidBy() { return paidBy; }
    public void setPaidBy(User value) { paidBy = value; }
    public User getCreatedBy() { return createdBy; }
    public void setCreatedBy(User value) { createdBy = value; }
    public SplitMethod getSplitMethod() { return splitMethod; }
    public void setSplitMethod(SplitMethod value) { splitMethod = value; }
    public String getReceiptUrl() { return receiptUrl; }
    public void setReceiptUrl(String value) { receiptUrl = value; }
    public ExpenseStatus getStatus() { return status; }
    public void setStatus(ExpenseStatus value) { status = value; }
    public Set<ExpenseSplit> getSplits() { return splits; }
    public void setSplits(Set<ExpenseSplit> value) { splits = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime value) { createdAt = value; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime value) { updatedAt = value; }
    public OffsetDateTime getDeletedAt() { return deletedAt; }
    public void setDeletedAt(OffsetDateTime value) { deletedAt = value; }
}