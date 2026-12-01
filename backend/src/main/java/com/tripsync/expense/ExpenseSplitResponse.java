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

}
