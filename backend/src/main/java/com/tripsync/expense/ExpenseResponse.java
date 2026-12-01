package com.tripsync.expense;

import com.tripsync.common.PageResponse;
import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Value
@Builder
@Jacksonized
public class ExpenseResponse {
    UUID id;
    UUID tripId;
    String title;
    Long amountMinor;
    String currency;
    UUID categoryId;
    String categoryName;
    String categoryIcon;
    String categoryColor;
    String description;
    OffsetDateTime expenseDate;
    UUID paidById;
    String paidByName;
    UUID createdById;
    SplitMethod splitMethod;
    String receiptUrl;
    ExpenseStatus status;
    OffsetDateTime createdAt;
    OffsetDateTime updatedAt;
    List<ExpenseSplitResponse> splits;

}
