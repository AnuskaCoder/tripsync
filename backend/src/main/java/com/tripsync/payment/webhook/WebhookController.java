package com.tripsync.payment.webhook;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/webhooks")
@RequiredArgsConstructor
@Slf4j
public class WebhookController {

    private final WebhookProcessor webhookProcessor;

    @PostMapping("/upi")
    public ResponseEntity<Map<String, String>> handleUpiWebhook(
            @RequestHeader(value = "X-UPI-Signature", required = false) String signature,
            @RequestBody Map<String, Object> payload
    ) {
        String externalId = (String) payload.get("upiRefId");
        if (externalId == null) {
            externalId = (String) payload.get("upiTransactionId");
        }

        log.info("Received UPI webhook: externalId={}, payload={}", externalId, payload);

        webhookProcessor.receiveWebhook(
                WebhookProvider.UPI,
                "UPI_TRANSACTION_UPDATE",
                externalId,
                payload.toString(),
                signature
        );

        return ResponseEntity.ok(Map.of("status", "received"));
    }

    @PostMapping("/razorpay")
    public ResponseEntity<Map<String, String>> handleRazorpayWebhook(
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature,
            @RequestBody Map<String, Object> payload
    ) {
        String eventType = (String) payload.get("event");
        String paymentId = null;
        if (payload.get("payload") instanceof Map<?, ?> pay) {
            if (pay.get("payment") instanceof Map<?, ?> p) {
                paymentId = (String) p.get("id");
            }
        }

        log.info("Received Razorpay webhook: event={}, paymentId={}", eventType, paymentId);

        webhookProcessor.receiveWebhook(
                WebhookProvider.RAZORPAY,
                eventType != null ? eventType : "UNKNOWN",
                paymentId != null ? paymentId : "unknown",
                payload.toString(),
                signature
        );

        return ResponseEntity.ok(Map.of("status", "received"));
    }

    @PostMapping("/phonepe")
    public ResponseEntity<Map<String, String>> handlePhonePeWebhook(
            @RequestHeader(value = "X-PhonePe-Signature", required = false) String signature,
            @RequestBody Map<String, Object> payload
    ) {
        log.info("Received PhonePe webhook: payload={}", payload);

        webhookProcessor.receiveWebhook(
                WebhookProvider.PHONEPE,
                "PHONEPE_EVENT",
                (String) payload.get("transactionId"),
                payload.toString(),
                signature
        );

        return ResponseEntity.ok(Map.of("status", "received"));
    }

    @PostMapping("/generic")
    public ResponseEntity<Map<String, String>> handleGenericWebhook(
            @RequestParam String provider,
            @RequestHeader(value = "X-Signature", required = false) String signature,
            @RequestBody Map<String, Object> payload
    ) {
        WebhookProvider webhookProvider;
        try {
            webhookProvider = WebhookProvider.valueOf(provider.toUpperCase());
        } catch (IllegalArgumentException e) {
            webhookProvider = WebhookProvider.CUSTOM;
        }

        String externalId = (String) payload.get("id");
        if (externalId == null) {
            externalId = (String) payload.get("transaction_id");
        }

        log.info("Received generic webhook: provider={}, externalId={}", provider, externalId);

        webhookProcessor.receiveWebhook(
                webhookProvider,
                "GENERIC_EVENT",
                externalId != null ? externalId : "unknown",
                payload.toString(),
                signature
        );

        return ResponseEntity.ok(Map.of("status", "received"));
    }
}