package com.tripsync.payment.webhook;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WebhookEventRepository extends JpaRepository<WebhookEvent, UUID> {

    @Query("SELECT we FROM WebhookEvent we WHERE we.provider = :provider AND we.externalId = :externalId")
    Optional<WebhookEvent> findByProviderAndExternalId(@Param("provider") WebhookProvider provider, @Param("externalId") String externalId);

    @Query("SELECT we FROM WebhookEvent we WHERE we.paymentId = :paymentId ORDER BY we.createdAt DESC")
    List<WebhookEvent> findByPaymentId(@Param("paymentId") UUID paymentId);

    @Query("SELECT we FROM WebhookEvent we WHERE we.processed = false AND we.retryCount < 3 ORDER BY we.createdAt ASC")
    List<WebhookEvent> findUnprocessedEvents();

    long countByProviderAndProcessedFalse(WebhookProvider provider);
}