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
public class SplitUpdateRequest {
    @NotNull
    BeneficiaryType beneficiaryType;

    @NotNull
    UUID beneficiaryId;

    @NotNull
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
    public boolean isExcluded() { return Boolean.TRUE.equals(isExcluded); }
}
