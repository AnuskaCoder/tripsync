package com.tripsync.auth;

import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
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
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtTokenService jwtTokenService;
    private final PasswordEncoder passwordEncoder;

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
        return AuthResponse.builder()
                .user(AuthResponse.UserInfo.from(user))
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .build();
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
        return AuthResponse.builder()
                .user(AuthResponse.UserInfo.from(user))
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .build();
    }

    @Transactional
    public AuthResponse refreshToken(RefreshTokenRequest request) {
        String tokenHash = hashToken(request.getRefreshToken());
        
        RefreshToken storedToken = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TOKEN_INVALID, "Refresh token not found"));

        if (!storedToken.isValid()) {
            if (storedToken.isExpired()) {
                throw new TripSyncException(ErrorCode.TOKEN_EXPIRED, "Refresh token expired");
            }
            throw new TripSyncException(ErrorCode.TOKEN_REVOKED, "Refresh token revoked");
        }

        // Check for token reuse (security feature)
        if (storedToken.getReplacedByTokenHash() != null) {
            // Token was already used - potential theft, revoke all user tokens
            log.warn("Refresh token reuse detected for user: {}", storedToken.getUser().getId());
            refreshTokenRepository.revokeAllUserTokens(storedToken.getUser().getId(), OffsetDateTime.now());
            throw new TripSyncException(ErrorCode.REFRESH_TOKEN_REUSED, "Refresh token reuse detected");
        }

        User user = storedToken.getUser();
        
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
        RefreshToken newTokenEntity = RefreshToken.builder()
                .user(user)
                .tokenHash(newRefreshTokenHash)
                .expiresAt(OffsetDateTime.now().plusDays(jwtTokenService.getRefreshTokenTtlDays()))
                .build();
        refreshTokenRepository.save(newTokenEntity);

        log.debug("Token refreshed for user: {}", user.getId());
        return AuthResponse.builder()
                .user(AuthResponse.UserInfo.from(user))
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
                .build();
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

    public User getUserById(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));
    }

    public String encodePassword(String rawPassword) {
        return passwordEncoder.encode(rawPassword);
    }

    private void saveRefreshToken(UUID userId, String refreshToken) {
        String tokenHash = hashToken(refreshToken);
        RefreshToken token = RefreshToken.builder()
                .user(User.builder().id(userId).build())
                .tokenHash(tokenHash)
                .expiresAt(OffsetDateTime.now().plusDays(jwtTokenService.getRefreshTokenTtlDays()))
                .build();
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