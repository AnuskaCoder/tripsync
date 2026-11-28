package com.tripsync.settlement;

import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

import java.time.OffsetDateTime;
import java.util.UUID;

@Value
@Builder
@Jacksonized
public class SettlementResponse {
    UUID id;
    UUID tripId;
    UUID fromUserId;
    String fromUserName;
    UUID toUserId;
    String toUserName;
    Long amountMinor;
    PaymentStatus status;
    PaymentMethod paymentMethod;
    String referenceId;
    String upiTransactionId;
    String notes;
    OffsetDateTime settledAt;
    OffsetDateTime createdAt;
}