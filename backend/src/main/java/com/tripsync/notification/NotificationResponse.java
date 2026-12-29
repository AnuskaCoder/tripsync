package com.tripsync.notification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationResponse {
    private UUID id;
    private UUID userId;
    private UUID tripId;
    private String type;
    private String title;
    private String message;
    private UUID referenceId;
    private boolean isRead;
    private OffsetDateTime readAt;
    private OffsetDateTime createdAt;
}
