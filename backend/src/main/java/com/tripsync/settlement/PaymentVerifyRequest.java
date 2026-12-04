package com.tripsync.settlement;

import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

@Value
@Builder
@Jacksonized
public class PaymentVerifyRequest {
    @NotNull
    Boolean approved;

    @Size(max = 100)
    String upiTransactionId;

    @Size(max = 100)
    String upiRefId;

    @Size(max = 500)
    String rejectionReason;
}