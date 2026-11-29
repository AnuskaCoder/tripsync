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
        this.valid=valid; this.totalAllocatedMinor=totalAllocatedMinor; this.expenseAmountMinor=expenseAmountMinor;
        this.differenceMinor=differenceMinor; this.errors=errors;
    }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final SplitValidationResponse value = new SplitValidationResponse();
        public Builder valid(Boolean v) { value.valid = v; return this; }
        public Builder totalAllocatedMinor(Long v) { value.totalAllocatedMinor = v; return this; }
        public Builder expenseAmountMinor(Long v) { value.expenseAmountMinor = v; return this; }
        public Builder differenceMinor(Long v) { value.differenceMinor = v; return this; }
        public Builder errors(List<String> v) { value.errors = v; return this; }
        public SplitValidationResponse build() { return value; }
    }
}
