package com.tripsync.settlement;

import jakarta.validation.constraints.*;
import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

import java.util.UUID;

@Value
@Builder
@Jacksonized
public class UpiIntentRequest {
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
    @Size(min = 1, max = 100)
    String receiverUpiId;

    @NotNull
    @Size(min = 1, max = 100)
    String receiverName;

    @Size(max = 200)
    String note;
}