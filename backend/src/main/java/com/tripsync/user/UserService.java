package com.tripsync.user;

import com.tripsync.auth.AuthService;
import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final UserRepository userRepository;
    private final AuthService authService;
    private final org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;
    private final com.tripsync.auth.RefreshTokenRepository refreshTokenRepository;
    private final com.tripsync.media.MediaService mediaService;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;

    public record SessionView(UUID id, java.time.OffsetDateTime createdAt, java.time.OffsetDateTime expiresAt,
                              java.time.OffsetDateTime revokedAt) {}

    public User getCurrentUser(UUID userId) {
        return authService.getUserById(userId);
    }

    @Transactional
    public User updateProfile(UUID userId, UserProfileUpdateRequest request) {
        User user = authService.getUserById(userId);

        if (request.getFullName() != null) {
            user.setFullName(request.getFullName());
        }
        if (request.getPhone() != null) {
            user.setPhone(request.getPhone());
        }
        if (request.getUpiId() != null) {
            user.setUpiId(request.getUpiId());
        }
        if (request.getLocale() != null) {
            user.setLocale(request.getLocale());
        }
        if (request.getTimezone() != null) {
            user.setTimezone(request.getTimezone());
        }

        user = userRepository.save(user);
        log.info("Profile updated for user: {}", userId);
        return user;
    }

    @Transactional
    public String uploadAvatar(UUID userId, MultipartFile file) throws IOException {
        User user = authService.getUserById(userId);
        String url = mediaService.uploadFile(null, userId, file, "avatars");
        user.setAvatarUrl(url);
        userRepository.save(user);
        return url;
    }

    @Transactional
    public void changePassword(UUID userId, String currentPassword, String newPassword) {
        if (newPassword == null || newPassword.length() < 8) {
            throw new TripSyncException(ErrorCode.INVALID_INPUT, "New password must be at least 8 characters");
        }
        User user = authService.getUserById(userId);
        if (currentPassword == null || !passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new TripSyncException(ErrorCode.INVALID_CREDENTIALS, "Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        refreshTokenRepository.revokeAllUserTokens(userId, java.time.OffsetDateTime.now());
        log.info("Password changed for user: {}", userId);
    }

    public java.util.List<SessionView> getSessions(UUID userId) {
        authService.getUserById(userId);
        return refreshTokenRepository.findByUserIdAndRevokedAtIsNull(userId).stream()
                .map(t -> new SessionView(t.getId(), t.getCreatedAt(), t.getExpiresAt(), t.getRevokedAt()))
                .toList();
    }

    @Transactional
    public void revokeSession(UUID userId, UUID sessionId) {
        var token = refreshTokenRepository.findById(sessionId)
                .filter(t -> t.getUser() != null && userId.equals(t.getUser().getId()))
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Session not found"));
        token.setRevokedAt(java.time.OffsetDateTime.now());
        refreshTokenRepository.save(token);
    }

    @Transactional
    public void revokeAllSessions(UUID userId) {
        refreshTokenRepository.revokeAllUserTokens(userId, java.time.OffsetDateTime.now());
    }

    public java.util.Map<String, Object> getPreferences(UUID userId) {
        User user = authService.getUserById(userId);
        Map<String, Object> prefs = new java.util.LinkedHashMap<>();
        try {
            if (user.getPreferencesJson() != null && !user.getPreferencesJson().isBlank()) {
                prefs.putAll(objectMapper.readValue(user.getPreferencesJson(), Map.class));
            }
        } catch (Exception e) {
            log.warn("Failed to parse preferences for user {}: {}", userId, e.getMessage());
        }
        prefs.putIfAbsent("locale", user.getLocale());
        prefs.putIfAbsent("timezone", user.getTimezone());
        prefs.putIfAbsent("notificationPreferences", Map.of(
                "tripInvitations", true, "newExpenses", true, "settlementReminders", true, "aiRecommendations", true));
        return prefs;
    }

    @Transactional
    public java.util.Map<String, Object> updatePreferences(UUID userId, java.util.Map<String, Object> updates) {
        User user = authService.getUserById(userId);
        Map<String, Object> prefs;
        try {
            prefs = (user.getPreferencesJson() != null && !user.getPreferencesJson().isBlank())
                    ? objectMapper.readValue(user.getPreferencesJson(), Map.class)
                    : new java.util.LinkedHashMap<>();
        } catch (Exception e) {
            prefs = new java.util.LinkedHashMap<>();
        }
        if (updates != null) {
            prefs.putAll(updates);
            if (updates.get("locale") instanceof String s && !s.isBlank()) user.setLocale(s);
            if (updates.get("timezone") instanceof String s && !s.isBlank()) user.setTimezone(s);
        }
        try {
            user.setPreferencesJson(objectMapper.writeValueAsString(prefs));
        } catch (Exception e) {
            throw new TripSyncException(ErrorCode.INTERNAL_ERROR, "Failed to save preferences", e);
        }
        userRepository.save(user);
        return getPreferences(userId);
    }

    @Transactional
    public void deactivateAccount(UUID userId) {
        User user = authService.getUserById(userId);
        user.setActive(false);
        userRepository.save(user);
        refreshTokenRepository.revokeAllUserTokens(userId, java.time.OffsetDateTime.now());
        log.info("Account deactivated for user: {}", userId);
    }
}