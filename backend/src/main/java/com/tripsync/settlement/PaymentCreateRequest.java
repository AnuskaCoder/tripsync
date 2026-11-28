package com.tripsync.settlement;

import jakarta.validation.constraints.*;
import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

import java.util.UUID;

@Value
@Builder
@Jacksonized
public class PaymentCreateRequest {
    @NotNull
    UUID senderId;

    @NotNull
    UUID receiverId;

    @NotNull
    @Min(1)
    Long amountMinor;

    @Size(min = 3, max = 3)
    String currency;

    @NotNull
    PaymentMethod method;

    @Size(max = 100)
    String referenceId;

    @NotNull
    @Size(min = 1, max = 100)
    String idempotencyKey;
}