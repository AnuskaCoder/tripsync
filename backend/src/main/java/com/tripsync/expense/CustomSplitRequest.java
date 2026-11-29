package com.tripsync.expense;

import jakarta.validation.constraints.*;
import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

import java.math.BigDecimal;
import java.util.UUID;

@Value
@Builder
@Jacksonized
public class CustomSplitRequest {
    @NotNull
    BeneficiaryType beneficiaryType;

    @NotNull
    UUID beneficiaryId;

    @Min(0)
    Long amountMinor;

    BigDecimal weight;

    @DecimalMin(value = "0.0", inclusive = true)
    @DecimalMax(value = "100.0", inclusive = true)
    BigDecimal percentage;

    Boolean isExcluded;

    public BeneficiaryType getBeneficiaryType() { return beneficiaryType; }
    public UUID getBeneficiaryId() { return beneficiaryId; }
    public Long getAmountMinor() { return amountMinor; }
    public BigDecimal getWeight() { return weight; }
    public BigDecimal getPercentage() { return percentage; }
    public Boolean getIsExcluded() { return isExcluded; }
}
