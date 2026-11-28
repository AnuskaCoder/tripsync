package com.tripsync.settlement;

import lombok.Builder;
import lombok.Value;
import lombok.extern.jackson.Jacksonized;

@Value
@Builder
@Jacksonized
public class UpiIntentResponse {
    String upiUrl;
    String qrCodeData;
}