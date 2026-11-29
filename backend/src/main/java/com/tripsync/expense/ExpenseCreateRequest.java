package com.tripsync.expense;

import jakarta.validation.constraints.*;
import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Value
@Builder
@Jacksonized
public class ExpenseCreateRequest {
    @NotNull
    UUID tripId;

    @NotBlank
    @Size(max = 200)
    String title;

    @NotNull
    @Min(1)
    Long amountMinor;

    @NotBlank
    @Size(min = 3, max = 3)
    String currency;

    @NotNull
    UUID categoryId;

    @Size(max = 2000)
    String description;

    @NotNull
    OffsetDateTime expenseDate;

    @NotNull
    UUID paidBy;

    SplitMethod splitMethod;

    @Size(max = 500)
    String receiptUrl;

    List<CustomSplitRequest> customSplits;

    Set<UUID> excludedParticipantIds;

    public UUID getTripId() { return tripId; }
    public String getTitle() { return title; }
    public Long getAmountMinor() { return amountMinor; }
    public String getCurrency() { return currency; }
    public UUID getCategoryId() { return categoryId; }
    public String getDescription() { return description; }
    public OffsetDateTime getExpenseDate() { return expenseDate; }
    public UUID getPaidBy() { return paidBy; }
    public SplitMethod getSplitMethod() { return splitMethod; }
    public String getReceiptUrl() { return receiptUrl; }
    public List<CustomSplitRequest> getCustomSplits() { return customSplits; }
    public Set<UUID> getExcludedParticipantIds() { return excludedParticipantIds; }
}
