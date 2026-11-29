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

    public ExpenseResponse(UUID id, UUID tripId, String title, Long amountMinor, String currency,
                           UUID categoryId, String categoryName, String categoryIcon, String categoryColor,
                           String description, OffsetDateTime expenseDate, UUID paidById, String paidByName,
                           UUID createdById, SplitMethod splitMethod, String receiptUrl, ExpenseStatus status,
                           OffsetDateTime createdAt, OffsetDateTime updatedAt, List<ExpenseSplitResponse> splits) {
        this.id=id; this.tripId=tripId; this.title=title; this.amountMinor=amountMinor; this.currency=currency;
        this.categoryId=categoryId; this.categoryName=categoryName; this.categoryIcon=categoryIcon; this.categoryColor=categoryColor;
        this.description=description; this.expenseDate=expenseDate; this.paidById=paidById; this.paidByName=paidByName;
        this.createdById=createdById; this.splitMethod=splitMethod; this.receiptUrl=receiptUrl; this.status=status;
        this.createdAt=createdAt; this.updatedAt=updatedAt; this.splits=splits;
    }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final ExpenseResponse value = new ExpenseResponse();
        public Builder id(UUID v){value.id=v;return this;} public Builder tripId(UUID v){value.tripId=v;return this;}
        public Builder title(String v){value.title=v;return this;} public Builder amountMinor(Long v){value.amountMinor=v;return this;}
        public Builder currency(String v){value.currency=v;return this;} public Builder categoryId(UUID v){value.categoryId=v;return this;}
        public Builder categoryName(String v){value.categoryName=v;return this;} public Builder categoryIcon(String v){value.categoryIcon=v;return this;}
        public Builder categoryColor(String v){value.categoryColor=v;return this;} public Builder description(String v){value.description=v;return this;}
        public Builder expenseDate(OffsetDateTime v){value.expenseDate=v;return this;} public Builder paidById(UUID v){value.paidById=v;return this;}
        public Builder paidByName(String v){value.paidByName=v;return this;} public Builder createdById(UUID v){value.createdById=v;return this;}
        public Builder splitMethod(SplitMethod v){value.splitMethod=v;return this;} public Builder receiptUrl(String v){value.receiptUrl=v;return this;}
        public Builder status(ExpenseStatus v){value.status=v;return this;} public Builder createdAt(OffsetDateTime v){value.createdAt=v;return this;}
        public Builder updatedAt(OffsetDateTime v){value.updatedAt=v;return this;} public Builder splits(List<ExpenseSplitResponse> v){value.splits=v;return this;}
        public ExpenseResponse build(){return value;}
    }
}
