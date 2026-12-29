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

import java.util.List;
import java.util.Map;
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

    @PostMapping(value = "/me/avatar", consumes = "multipart/form-data")
    public ResponseEntity<ApiResponse<String>> uploadAvatar(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("file") MultipartFile file) {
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

    // ── Sessions ─────────────────────────────────────────────────────────────

    @GetMapping("/me/sessions")
    public ResponseEntity<ApiResponse<List<UserService.SessionView>>> getSessions(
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

    @DeleteMapping("/me/sessions")
    public ResponseEntity<ApiResponse<Void>> revokeAllSessions(
            @AuthenticationPrincipal UserPrincipal principal) {
        userService.revokeAllSessions(principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "All sessions revoked"));
    }

    // ── Preferences ──────────────────────────────────────────────────────────

    @GetMapping("/me/preferences")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getPreferences(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(userService.getPreferences(principal.getUserId())));
    }

    @PutMapping("/me/preferences")
    public ResponseEntity<ApiResponse<Map<String, Object>>> putPreferences(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> updates) {
        return ResponseEntity.ok(ApiResponse.success(
                userService.updatePreferences(principal.getUserId(), updates), "Preferences updated"));
    }

    @PatchMapping("/me/preferences")
    public ResponseEntity<ApiResponse<Map<String, Object>>> patchPreferences(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody Map<String, Object> updates) {
        return ResponseEntity.ok(ApiResponse.success(
                userService.updatePreferences(principal.getUserId(), updates), "Preferences updated"));
    }

    // ── Inner DTOs ────────────────────────────────────────────────────────────

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChangePasswordRequest {
        private String currentPassword;
        private String newPassword;
    }
}
