package com.tripsync.settlement;

import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

import java.time.OffsetDateTime;
import java.util.UUID;

@Value
@Builder
@Jacksonized
public class PaymentResponse {
    UUID id;
    UUID tripId;
    UUID senderId;
    String senderName;
    UUID receiverId;
    String receiverName;
    Long amountMinor;
    String currency;
    PaymentMethod method;
    String referenceId;
    PaymentStatus status;
    OffsetDateTime paymentDate;
    OffsetDateTime verifiedAt;
    UUID verifiedById;
    String upiTransactionId;
    String upiRefId;
    String failureReason;
    OffsetDateTime createdAt;
}