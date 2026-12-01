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
        this.id = id;
        this.beneficiaryType = beneficiaryType;
        this.beneficiaryId = beneficiaryId;
        this.amountMinor = amountMinor;
        this.weight = weight;
        this.percentage = percentage;
        this.isExcluded = isExcluded;
    }
}
