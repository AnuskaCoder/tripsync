package com.tripsync.settlement;

import jakarta.validation.constraints.*;
import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

import java.util.UUID;

@Value
@Builder
@Jacksonized
public class SettlementCreateRequest {
    @NotNull
    UUID fromUserId;

    @NotNull
    UUID toUserId;

    @NotNull
    @Min(1)
    Long amountMinor;

    PaymentMethod paymentMethod;

    @Size(max = 100)
    String referenceId;

    @Size(max = 500)
    String notes;
}