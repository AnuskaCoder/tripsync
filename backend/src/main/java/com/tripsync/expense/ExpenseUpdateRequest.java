package com.tripsync.expense;

import jakarta.validation.constraints.*;
import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Value
@Builder
@Jacksonized
public class ExpenseUpdateRequest {
    @Size(max = 200)
    String title;

    @Min(1)
    Long amountMinor;

    UUID categoryId;

    @Size(max = 2000)
    String description;

    OffsetDateTime expenseDate;

    UUID paidBy;

    SplitMethod splitMethod;

    @Size(max = 500)
    String receiptUrl;

    ExpenseStatus status;

    List<CustomSplitRequest> customSplits;

    public String getTitle() { return title; }
    public Long getAmountMinor() { return amountMinor; }
    public UUID getCategoryId() { return categoryId; }
    public String getDescription() { return description; }
    public OffsetDateTime getExpenseDate() { return expenseDate; }
    public UUID getPaidBy() { return paidBy; }
    public SplitMethod getSplitMethod() { return splitMethod; }
    public String getReceiptUrl() { return receiptUrl; }
    public ExpenseStatus getStatus() { return status; }
    public List<CustomSplitRequest> getCustomSplits() { return customSplits; }
}
