package com.tripsync.notification;

import com.tripsync.common.ErrorCode;
import com.tripsync.common.PageResponse;
import com.tripsync.common.TripSyncException;
import com.tripsync.trip.Trip;
import com.tripsync.trip.TripParticipant;
import com.tripsync.trip.TripParticipantRepository;
import com.tripsync.user.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final TripParticipantRepository participantRepository;

    public PageResponse<NotificationResponse> getNotifications(UUID userId, Pageable pageable, boolean unreadOnly) {
        Page<Notification> page = unreadOnly
                ? notificationRepository.findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId, pageable)
                : notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        return PageResponse.of(page.map(this::toResponse));
    }

    public long getUnreadCount(UUID userId) {
        return notificationRepository.countByUserIdAndIsReadFalse(userId);
    }

    @Transactional
    public NotificationResponse markRead(UUID notificationId, UUID userId) {
        Notification n = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Notification not found"));
        if (!n.isRead()) {
            n.setRead(true);
            n.setReadAt(OffsetDateTime.now());
            n = notificationRepository.save(n);
        }
        return toResponse(n);
    }

    @Transactional
    public void markAllRead(UUID userId) {
        notificationRepository.markAllRead(userId, OffsetDateTime.now());
    }

    @Transactional
    public void notifyUser(User user, Trip trip, NotificationType type, String title, String message, UUID referenceId) {
        if (user == null) return;
        Notification n = Notification.builder()
                .user(user)
                .trip(trip)
                .type(type)
                .title(title)
                .message(message)
                .referenceId(referenceId)
                .isRead(false)
                .build();
        notificationRepository.save(n);
    }

    @Transactional
    public void notifyTripMembers(Trip trip, UUID excludeUserId, NotificationType type,
                                  String title, String message, UUID referenceId) {
        if (trip == null) return;
        List<TripParticipant> participants = participantRepository.findActiveByTripId(trip.getId());
        for (TripParticipant p : participants) {
            User u = p.getUser();
            if (u == null || u.getId().equals(excludeUserId)) continue;
            if (u.getPreferencesJson() != null && u.getPreferencesJson().contains("\"notifications\":false")) continue;
            notifyUser(u, trip, type, title, message, referenceId);
        }
        if (trip.getCreator() != null && !trip.getCreator().getId().equals(excludeUserId)
                && participants.stream().noneMatch(p -> p.getUser() != null && p.getUser().getId().equals(trip.getCreator().getId()))) {
            notifyUser(trip.getCreator(), trip, type, title, message, referenceId);
        }
        log.debug("Notified trip members of {}: {}", trip.getId(), title);
    }

    private NotificationResponse toResponse(Notification n) {
        return NotificationResponse.builder()
                .id(n.getId())
                .userId(n.getUser() != null ? n.getUser().getId() : null)
                .tripId(n.getTrip() != null ? n.getTrip().getId() : null)
                .type(n.getType() != null ? n.getType().name() : null)
                .title(n.getTitle())
                .message(n.getMessage())
                .referenceId(n.getReferenceId())
                .isRead(n.isRead())
                .readAt(n.getReadAt())
                .createdAt(n.getCreatedAt())
                .build();
    }
}
