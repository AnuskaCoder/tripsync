package com.tripsync.payment.webhook;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "webhook_events", indexes = {
        @Index(name = "idx_webhook_events_provider", columnList = "provider"),
        @Index(name = "idx_webhook_events_payment_id", columnList = "payment_id"),
        @Index(name = "idx_webhook_events_processed", columnList = "processed"),
        @Index(name = "idx_webhook_events_created_at", columnList = "created_at")
})
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WebhookEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(name = "provider", nullable = false)
    private WebhookProvider provider;

    @Column(name = "event_type", nullable = false, length = 100)
    private String eventType;

    @Column(name = "payment_id")
    private UUID paymentId;

    @Column(name = "external_id", length = 100)
    private String externalId;

    @Column(columnDefinition = "TEXT")
    private String payload;

    @Column(name = "signature", length = 500)
    private String signature;

    @Column(name = "processed", nullable = false)
    @Builder.Default
    private boolean processed = false;

    @Column(name = "processed_at")
    private OffsetDateTime processedAt;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @Column(name = "retry_count", nullable = false)
    @Builder.Default
    private int retryCount = 0;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public WebhookProvider getProvider() { return provider; }
    public void setProvider(WebhookProvider value) { provider = value; }
    public String getEventType() { return eventType; }
    public void setEventType(String value) { eventType = value; }
    public UUID getPaymentId() { return paymentId; }
    public void setPaymentId(UUID value) { paymentId = value; }
    public String getExternalId() { return externalId; }
    public void setExternalId(String value) { externalId = value; }
    public String getPayload() { return payload; }
    public void setPayload(String value) { payload = value; }
    public String getSignature() { return signature; }
    public void setSignature(String value) { signature = value; }
    public boolean isProcessed() { return processed; }
    public void setProcessed(boolean value) { processed = value; }
    public OffsetDateTime getProcessedAt() { return processedAt; }
    public void setProcessedAt(OffsetDateTime value) { processedAt = value; }
    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String value) { errorMessage = value; }
    public int getRetryCount() { return retryCount; }
    public void setRetryCount(int value) { retryCount = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime value) { createdAt = value; }
}