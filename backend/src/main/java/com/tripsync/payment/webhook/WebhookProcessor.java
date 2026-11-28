package com.tripsync.payment.webhook;

import com.tripsync.payment.PaymentService;
import com.tripsync.settlement.Payment;
import com.tripsync.settlement.PaymentRepository;
import com.tripsync.settlement.PaymentStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class WebhookProcessor {

    private final WebhookEventRepository webhookEventRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentService paymentService;

    @Transactional
    public WebhookEvent receiveWebhook(WebhookProvider provider, String eventType, String externalId,
                                       String payload, String signature) {
        // Check for duplicate
        Optional<WebhookEvent> existing = webhookEventRepository.findByProviderAndExternalId(provider, externalId);
        if (existing.isPresent()) {
            log.warn("Duplicate webhook received: provider={}, externalId={}", provider, externalId);
            return existing.get();
        }

        WebhookEvent event = WebhookEvent.builder()
                .provider(provider)
                .eventType(eventType)
                .externalId(externalId)
                .payload(payload)
                .signature(signature)
                .build();

        event = webhookEventRepository.save(event);

        // Process asynchronously (in real implementation, this would be a message queue)
        processEvent(event);

        return event;
    }

    @Transactional
    public void processEvent(WebhookEvent event) {
        try {
            switch (event.getProvider()) {
                case UPI -> processUpiWebhook(event);
                case RAZORPAY -> processRazorpayWebhook(event);
                case PHONEPE -> processPhonePeWebhook(event);
                case GOOGLE_PAY -> processGooglePayWebhook(event);
                case PAYTM -> processPaytmWebhook(event);
                default -> processGenericWebhook(event);
            }

            event.setProcessed(true);
            event.setProcessedAt(OffsetDateTime.now());
            webhookEventRepository.save(event);

        } catch (Exception e) {
            log.error("Failed to process webhook event: {}", event.getId(), e);
            event.setRetryCount(event.getRetryCount() + 1);
            event.setErrorMessage(e.getMessage());
            webhookEventRepository.save(event);
        }
    }

    private void processUpiWebhook(WebhookEvent event) {
        // Parse UPI webhook payload
        // Expected format: { "upiRefId": "12345", "upiTransactionId": "UPI123", "status": "SUCCESS", "amount": 10000 }
        String payload = event.getPayload();
        
        // Extract payment ID from payload or external ID
        String upiRefId = extractJsonValue(payload, "upiRefId");
        String upiTransactionId = extractJsonValue(payload, "upiTransactionId");
        String status = extractJsonValue(payload, "status");

        if (upiRefId == null && upiTransactionId == null) {
            throw new IllegalArgumentException("UPI webhook missing reference IDs");
        }

        // Find payment by UPI ref ID or transaction ID
        Payment payment = null;
        if (upiRefId != null) {
            payment = paymentRepository.findByUpiRefId(upiRefId).orElse(null);
        }
        if (payment == null && upiTransactionId != null) {
            payment = paymentRepository.findByUpiTransactionId(upiTransactionId).orElse(null);
        }

        if (payment == null) {
            throw new IllegalArgumentException("Payment not found for UPI webhook: " + upiRefId + "/" + upiTransactionId);
        }

        event.setPaymentId(payment.getId());

        // Update payment status based on UPI status
        if ("SUCCESS".equalsIgnoreCase(status)) {
            payment.setStatus(PaymentStatus.CONFIRMED);
            payment.setVerifiedAt(OffsetDateTime.now());
            payment.setUpiTransactionId(upiTransactionId);
            payment.setUpiRefId(upiRefId);
        } else if ("FAILED".equalsIgnoreCase(status) || "DECLINED".equalsIgnoreCase(status)) {
            payment.setStatus(PaymentStatus.FAILED);
            payment.setFailureReason("UPI transaction failed: " + status);
        } else if ("PENDING".equalsIgnoreCase(status)) {
            payment.setStatus(PaymentStatus.PENDING);
        }

        paymentRepository.save(payment);
        log.info("UPI webhook processed for payment: {}, status: {}", payment.getId(), payment.getStatus());
    }

    private void processRazorpayWebhook(WebhookEvent event) {
        // Razorpay webhook format
        String payload = event.getPayload();
        String paymentId = extractJsonValue(payload, "payment", "id");
        String status = extractJsonValue(payload, "payment", "status");
        String orderId = extractJsonValue(payload, "payment", "order_id");

        // Implementation would find payment by order_id or payment_id
        log.info("Razorpay webhook: paymentId={}, status={}", paymentId, status);
    }

    private void processPhonePeWebhook(WebhookEvent event) {
        // PhonePe webhook format
        log.info("PhonePe webhook received");
    }

    private void processGooglePayWebhook(WebhookEvent event) {
        // Google Pay webhook format
        log.info("Google Pay webhook received");
    }

    private void processPaytmWebhook(WebhookEvent event) {
        // Paytm webhook format
        log.info("Paytm webhook received");
    }

    private void processGenericWebhook(WebhookEvent event) {
        // Generic webhook processing
        log.info("Generic webhook received: {}", event.getEventType());
    }

    private String extractJsonValue(String json, String... path) {
        try {
            com.fasterxml.jackson.databind.JsonNode node = new com.fasterxml.jackson.databind.ObjectMapper().readTree(json);
            for (String key : path) {
                node = node.get(key);
                if (node == null) return null;
            }
            return node.asText();
        } catch (Exception e) {
            log.warn("Failed to extract JSON value: {}", e.getMessage());
            return null;
        }
    }

    @Transactional
    public void retryFailedEvents() {
        var events = webhookEventRepository.findUnprocessedEvents();
        for (WebhookEvent event : events) {
            processEvent(event);
        }
    }
}