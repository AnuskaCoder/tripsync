package com.tripsync.settlement;

import jakarta.validation.constraints.Size;
import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

@Value
@Builder
@Jacksonized
public class SettlementConfirmRequest {
    PaymentMethod paymentMethod;

    @Size(max = 100)
    String referenceId;

    @Size(max = 100)
    String upiTransactionId;
}