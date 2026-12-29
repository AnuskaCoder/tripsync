package com.tripsync.user;

import com.tripsync.common.ApiResponse;
import com.tripsync.auth.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<User>> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.getCurrentUser(principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(user));
    }

    @PatchMapping("/me")
    public ResponseEntity<ApiResponse<User>> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UserProfileUpdateRequest request) {
        User user = userService.updateProfile(principal.getUserId(), request);
        return ResponseEntity.ok(ApiResponse.success(user, "Profile updated successfully"));
    }

    @PostMapping("/me/avatar")
    public ResponseEntity<ApiResponse<String>> uploadAvatar(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("avatar") MultipartFile file) {
        try {
            String url = userService.uploadAvatar(principal.getUserId(), file);
            return ResponseEntity.ok(ApiResponse.success(url, "Avatar uploaded successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PostMapping("/me/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody ChangePasswordRequest request) {
        userService.changePassword(principal.getUserId(), request.getCurrentPassword(), request.getNewPassword());
        return ResponseEntity.ok(ApiResponse.success(null, "Password changed successfully"));
    }

    @DeleteMapping("/me")
    public ResponseEntity<ApiResponse<Void>> deactivateAccount(@AuthenticationPrincipal UserPrincipal principal) {
        userService.deactivateAccount(principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "Account deactivated"));
    }

    @GetMapping("/me/sessions")
    public ResponseEntity<ApiResponse<java.util.List<UserService.SessionView>>> getSessions(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(userService.getSessions(principal.getUserId())));
    }

    @DeleteMapping("/me/sessions/{sessionId}")
    public ResponseEntity<ApiResponse<Void>> revokeSession(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID sessionId) {
        userService.revokeSession(principal.getUserId(), sessionId);
        return ResponseEntity.ok(ApiResponse.success(null, "Session revoked"));
    }

    @PostMapping("/me/sessions/revoke-all")
    public ResponseEntity<ApiResponse<Void>> revokeAllSessions(@AuthenticationPrincipal UserPrincipal principal) {
        userService.revokeAllSessions(principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "All sessions revoked"));
    }

    @GetMapping("/me/preferences")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> getPreferences(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(userService.getPreferences(principal.getUserId())));
    }

    @PatchMapping("/me/preferences")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> updatePreferences(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody java.util.Map<String, Object> updates) {
        return ResponseEntity.ok(ApiResponse.success(
                userService.updatePreferences(principal.getUserId(), updates), "Preferences updated"));
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChangePasswordRequest {
        private String currentPassword;
        private String newPassword;
    }
}