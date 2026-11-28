package com.tripsync.auth;

import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class AuthServiceIntegrationTest extends IntegrationTestBase {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Test
    void register_shouldCreateUserAndReturnTokens() {
        RegisterRequest request = RegisterRequest.builder()
                .email("test@example.com")
                .password("password123")
                .fullName("Test User")
                .build();

        AuthResponse response = authService.register(request);

        assertThat(response).isNotNull();
        assertThat(response.getAccessToken()).isNotBlank();
        assertThat(response.getRefreshToken()).isNotBlank();
        assertThat(response.getUser()).isNotNull();
        assertThat(response.getUser().getEmail()).isEqualTo("test@example.com");
        assertThat(response.getUser().getFullName()).isEqualTo("Test User");

        // Verify user saved in database
        User savedUser = userRepository.findByEmail("test@example.com").orElseThrow();
        assertThat(savedUser.getFullName()).isEqualTo("Test User");
        assertThat(savedUser.isActive()).isTrue();
    }

    @Test
    void register_shouldFailWhenEmailAlreadyExists() {
        RegisterRequest request1 = RegisterRequest.builder()
                .email("duplicate@example.com")
                .password("password123")
                .fullName("User One")
                .build();
        authService.register(request1);

        RegisterRequest request2 = RegisterRequest.builder()
                .email("duplicate@example.com")
                .password("password456")
                .fullName("User Two")
                .build();

        assertThatThrownBy(() -> authService.register(request2))
                .isInstanceOf(TripSyncException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.EMAIL_ALREADY_EXISTS);
    }

    @Test
    void login_shouldReturnTokensForValidCredentials() {
        // First register
        RegisterRequest registerRequest = RegisterRequest.builder()
                .email("login@example.com")
                .password("password123")
                .fullName("Login User")
                .build();
        authService.register(registerRequest);

        // Then login
        LoginRequest loginRequest = LoginRequest.builder()
                .email("login@example.com")
                .password("password123")
                .build();

        AuthResponse response = authService.login(loginRequest);

        assertThat(response).isNotNull();
        assertThat(response.getAccessToken()).isNotBlank();
        assertThat(response.getRefreshToken()).isNotBlank();
        assertThat(response.getUser().getEmail()).isEqualTo("login@example.com");
    }

    @Test
    void login_shouldFailForInvalidPassword() {
        RegisterRequest registerRequest = RegisterRequest.builder()
                .email("wrongpass@example.com")
                .password("password123")
                .fullName("Wrong Pass User")
                .build();
        authService.register(registerRequest);

        LoginRequest loginRequest = LoginRequest.builder()
                .email("wrongpass@example.com")
                .password("wrongpassword")
                .build();

        assertThatThrownBy(() -> authService.login(loginRequest))
                .isInstanceOf(TripSyncException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.INVALID_CREDENTIALS);
    }

    @Test
    void login_shouldFailForNonExistentUser() {
        LoginRequest loginRequest = LoginRequest.builder()
                .email("nonexistent@example.com")
                .password("password123")
                .build();

        assertThatThrownBy(() -> authService.login(loginRequest))
                .isInstanceOf(TripSyncException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.INVALID_CREDENTIALS);
    }

    @Test
    void refreshToken_shouldRotateTokens() {
        RegisterRequest registerRequest = RegisterRequest.builder()
                .email("refresh@example.com")
                .password("password123")
                .fullName("Refresh User")
                .build();
        AuthResponse initial = authService.register(registerRequest);

        RefreshTokenRequest refreshRequest = RefreshTokenRequest.builder()
                .refreshToken(initial.getRefreshToken())
                .build();

        AuthResponse refreshed = authService.refreshToken(refreshRequest);

        assertThat(refreshed).isNotNull();
        assertThat(refreshed.getAccessToken()).isNotEqualTo(initial.getAccessToken());
        assertThat(refreshed.getRefreshToken()).isNotEqualTo(initial.getRefreshToken());
        assertThat(refreshed.getUser().getEmail()).isEqualTo("refresh@example.com");
    }

    @Test
    void refreshToken_shouldFailForRevokedToken() {
        RegisterRequest registerRequest = RegisterRequest.builder()
                .email("revoked@example.com")
                .password("password123")
                .fullName("Revoked User")
                .build();
        AuthResponse initial = authService.register(registerRequest);

        // First refresh
        AuthResponse firstRefresh = authService.refreshToken(
                RefreshTokenRequest.builder().refreshToken(initial.getRefreshToken()).build()
        );

        // Try to use the old refresh token again - should fail
        assertThatThrownBy(() -> authService.refreshToken(
                RefreshTokenRequest.builder().refreshToken(initial.getRefreshToken()).build()
        ))
                .isInstanceOf(TripSyncException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.REFRESH_TOKEN_REUSED);
    }

    @Test
    void logout_shouldRevokeRefreshToken() {
        RegisterRequest registerRequest = RegisterRequest.builder()
                .email("logout@example.com")
                .password("password123")
                .fullName("Logout User")
                .build();
        AuthResponse initial = authService.register(registerRequest);

        authService.logout(initial.getRefreshToken());

        // Try to use the revoked token
        assertThatThrownBy(() -> authService.refreshToken(
                RefreshTokenRequest.builder().refreshToken(initial.getRefreshToken()).build()
        ))
                .isInstanceOf(TripSyncException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.TOKEN_REVOKED);
    }
}