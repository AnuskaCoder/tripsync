package com.tripsync.payment.webhook;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class WebhookRetryScheduler {

    private final WebhookProcessor webhookProcessor;

    @Scheduled(fixedRate = 300000) // Every 5 minutes
    public void retryFailedWebhooks() {
        log.debug("Running webhook retry job");
        try {
            webhookProcessor.retryFailedEvents();
        } catch (Exception e) {
            log.error("Error during webhook retry", e);
        }
    }
}