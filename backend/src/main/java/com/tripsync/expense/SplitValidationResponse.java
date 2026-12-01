package com.tripsync.expense;

import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

import java.util.List;

@Value
@Builder
@Jacksonized
public class SplitValidationResponse {
    Boolean valid;
    Long totalAllocatedMinor;
    Long expenseAmountMinor;
    Long differenceMinor;
    List<String> errors;

    public SplitValidationResponse(Boolean valid, Long totalAllocatedMinor, Long expenseAmountMinor,
                                   Long differenceMinor, List<String> errors) {
        this.valid = valid;
        this.totalAllocatedMinor = totalAllocatedMinor;
        this.expenseAmountMinor = expenseAmountMinor;
        this.differenceMinor = differenceMinor;
        this.errors = errors;
    }
}
