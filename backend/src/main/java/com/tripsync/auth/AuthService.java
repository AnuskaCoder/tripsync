package com.tripsync.auth;

import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtTokenService jwtTokenService;
    private final PasswordEncoder passwordEncoder;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final org.springframework.beans.factory.ObjectProvider<org.springframework.mail.javamail.JavaMailSender> mailSenderProvider;

    @org.springframework.beans.factory.annotation.Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    @org.springframework.beans.factory.annotation.Value("${spring.mail.username:}")
    private String mailFrom;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new TripSyncException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }

        User user = User.builder()
                .email(request.getEmail().toLowerCase())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .roles(new HashSet<>(Set.of(UserRole.USER)))
                .build();

        user = userRepository.save(user);

        String accessToken = jwtTokenService.generateAccessToken(UserPrincipal.create(user));
        String refreshToken = jwtTokenService.generateRefreshToken(user.getId());
        saveRefreshToken(user.getId(), refreshToken);

        log.info("User registered: {}", user.getEmail());
        return new AuthResponse(AuthResponse.UserInfo.from(user), accessToken, refreshToken);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findActiveByEmail(request.getEmail().toLowerCase())
                .orElseThrow(() -> new TripSyncException(ErrorCode.INVALID_CREDENTIALS));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new TripSyncException(ErrorCode.INVALID_CREDENTIALS);
        }

        user.setLastLoginAt(OffsetDateTime.now());
        userRepository.save(user);

        String accessToken = jwtTokenService.generateAccessToken(UserPrincipal.create(user));
        String refreshToken = jwtTokenService.generateRefreshToken(user.getId());
        saveRefreshToken(user.getId(), refreshToken);

        log.info("User logged in: {}", user.getEmail());
        return new AuthResponse(AuthResponse.UserInfo.from(user), accessToken, refreshToken);
    }

    @Transactional
    public AuthResponse refreshToken(RefreshTokenRequest request) {
        String tokenHash = hashToken(request.getRefreshToken());
        
        RefreshToken storedToken = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TOKEN_INVALID, "Refresh token not found"));

        // Check for token reuse (security feature)
        if (storedToken.getReplacedByTokenHash() != null) {
            // Token was already used - potential theft, revoke all user tokens
            log.warn("Refresh token reuse detected for user: {}", storedToken.getUser().getId());
            refreshTokenRepository.revokeAllUserTokens(storedToken.getUser().getId(), OffsetDateTime.now());
            throw new TripSyncException(ErrorCode.REFRESH_TOKEN_REUSED, "Refresh token reuse detected");
        }

        if (!storedToken.isValid()) {
            if (storedToken.isExpired()) {
                throw new TripSyncException(ErrorCode.TOKEN_EXPIRED, "Refresh token expired");
            }
            throw new TripSyncException(ErrorCode.TOKEN_REVOKED, "Refresh token revoked");
        }

        User user = userRepository.findById(storedToken.getUser().getId())
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));
        
        // Generate new tokens
        String newAccessToken = jwtTokenService.generateAccessToken(UserPrincipal.create(user));
        String newRefreshToken = jwtTokenService.generateRefreshToken(user.getId());
        String newRefreshTokenHash = hashToken(newRefreshToken);

        // Atomically revoke old token and store new one
        int updated = refreshTokenRepository.revokeAndReplace(
                tokenHash, 
                OffsetDateTime.now(), 
                newRefreshTokenHash
        );
        
        if (updated == 0) {
            throw new TripSyncException(ErrorCode.TOKEN_INVALID, "Token refresh failed");
        }

        // Save new refresh token
        RefreshToken newTokenEntity = new RefreshToken(null, user, newRefreshTokenHash,
                OffsetDateTime.now().plusDays(jwtTokenService.getRefreshTokenTtlDays()),
                null, null, null);
        refreshTokenRepository.save(newTokenEntity);

        log.debug("Token refreshed for user: {}", user.getId());
        return new AuthResponse(AuthResponse.UserInfo.from(user), newAccessToken, newRefreshToken);
    }

    @Transactional
    public void logout(String refreshToken) {
        String tokenHash = hashToken(refreshToken);
        refreshTokenRepository.findByTokenHash(tokenHash)
                .ifPresent(token -> {
                    token.setRevokedAt(OffsetDateTime.now());
                    refreshTokenRepository.save(token);
                });
    }

    @Transactional
    public void logoutAllDevices(UUID userId) {
        refreshTokenRepository.revokeAllUserTokens(userId, OffsetDateTime.now());
    }

    @Transactional
    public void forgotPassword(String email) {
        // Never reveal whether the account exists.
        userRepository.findActiveByEmail(email.toLowerCase()).ifPresent(user -> {
            passwordResetTokenRepository.deleteByUserId(user.getId());
            String rawToken = UUID.randomUUID().toString() + UUID.randomUUID().toString();
            PasswordResetToken token = PasswordResetToken.builder()
                    .user(user)
                    .tokenHash(hashToken(rawToken))
                    .expiresAt(OffsetDateTime.now().plusHours(1))
                    .build();
            passwordResetTokenRepository.save(token);
            String base = frontendUrl != null && frontendUrl.contains(",") ? frontendUrl.split(",")[0].trim() : frontendUrl;
            String link = base + "/reset-password?token=" + rawToken;
            try {
                var mailSender = mailSenderProvider.getIfAvailable();
                if (mailSender == null) {
                    throw new IllegalStateException("No mail sender configured");
                }
                org.springframework.mail.SimpleMailMessage msg = new org.springframework.mail.SimpleMailMessage();
                if (mailFrom != null && !mailFrom.isBlank()) msg.setFrom(mailFrom);
                msg.setTo(user.getEmail());
                msg.setSubject("Reset your TripSync password");
                msg.setText("Hi " + user.getFullName() + ",\n\nReset your password using this link (valid for 1 hour):\n" + link
                        + "\n\nIf you did not request this, ignore this email.");
                mailSender.send(msg);
            } catch (Exception e) {
                // SMTP may be unconfigured; token is persisted and the request still succeeds generically.
                log.warn("Password reset email could not be sent (SMTP may be unconfigured): {}", e.getMessage());
            }
        });
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new TripSyncException(ErrorCode.TOKEN_INVALID, "Reset token is required");
        }
        if (newPassword == null || newPassword.length() < 8) {
            throw new TripSyncException(ErrorCode.INVALID_INPUT, "Password must be at least 8 characters");
        }
        PasswordResetToken token = passwordResetTokenRepository.findByTokenHash(hashToken(rawToken))
                .orElseThrow(() -> new TripSyncException(ErrorCode.TOKEN_INVALID, "Reset token is invalid"));
        if (token.getUsedAt() != null) {
            throw new TripSyncException(ErrorCode.TOKEN_INVALID, "Reset token has already been used");
        }
        if (OffsetDateTime.now().isAfter(token.getExpiresAt())) {
            throw new TripSyncException(ErrorCode.TOKEN_EXPIRED, "Reset token has expired");
        }
        User user = token.getUser();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        token.setUsedAt(OffsetDateTime.now());
        passwordResetTokenRepository.save(token);
        refreshTokenRepository.revokeAllUserTokens(user.getId(), OffsetDateTime.now());
        log.info("Password reset completed for user {}", user.getId());
    }

    public User getUserById(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));
    }

    public String encodePassword(String rawPassword) {
        return passwordEncoder.encode(rawPassword);
    }

    private void saveRefreshToken(UUID userId, String refreshToken) {
        String tokenHash = hashToken(refreshToken);
        User tokenUser = new User();
        tokenUser.setId(userId);
        RefreshToken token = new RefreshToken(null, tokenUser, tokenHash,
                OffsetDateTime.now().plusDays(jwtTokenService.getRefreshTokenTtlDays()),
                null, null, null);
        refreshTokenRepository.save(token);
    }

    private String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}
