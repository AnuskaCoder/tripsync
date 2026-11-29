package com.tripsync.expense;

import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

import java.math.BigDecimal;
import java.util.UUID;

@Value
@Builder
@Jacksonized
public class ExpenseSplitResponse {
    UUID id;
    BeneficiaryType beneficiaryType;
    UUID beneficiaryId;
    Long amountMinor;
    BigDecimal weight;
    BigDecimal percentage;
    Boolean isExcluded;

    public ExpenseSplitResponse(UUID id, BeneficiaryType beneficiaryType, UUID beneficiaryId, Long amountMinor,
                                BigDecimal weight, BigDecimal percentage, Boolean isExcluded) {
        this.id=id; this.beneficiaryType=beneficiaryType; this.beneficiaryId=beneficiaryId; this.amountMinor=amountMinor;
        this.weight=weight; this.percentage=percentage; this.isExcluded=isExcluded;
    }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final ExpenseSplitResponse value = new ExpenseSplitResponse();
        public Builder id(UUID v){value.id=v;return this;} public Builder beneficiaryType(BeneficiaryType v){value.beneficiaryType=v;return this;}
        public Builder beneficiaryId(UUID v){value.beneficiaryId=v;return this;} public Builder amountMinor(Long v){value.amountMinor=v;return this;}
        public Builder weight(BigDecimal v){value.weight=v;return this;} public Builder percentage(BigDecimal v){value.percentage=v;return this;}
        public Builder isExcluded(Boolean v){value.isExcluded=v;return this;} public ExpenseSplitResponse build(){return value;}
    }
}
