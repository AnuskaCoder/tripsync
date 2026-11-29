package com.tripsync.trip;

import com.tripsync.common.ApiResponse;
import com.tripsync.auth.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/trips/{tripId}/invitations")
@RequiredArgsConstructor
public class InvitationController {

    private final InvitationService invitationService;

    @PostMapping
    public ResponseEntity<ApiResponse<TripInvitation>> createInvitation(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @Valid @RequestBody InvitationCreateRequest request) {
        TripInvitation invitation = invitationService.createInvitation(tripId, principal.getUserId(), request);
        return ResponseEntity.ok(ApiResponse.success(invitation, "Invitation created successfully"));
    }
}

@RestController
@RequestMapping("/api/v1/invitations")
@RequiredArgsConstructor
public class PublicInvitationController {

    private final InvitationService invitationService;

    @GetMapping("/{token}")
    public ResponseEntity<ApiResponse<TripInvitation>> validateInvitation(@PathVariable String token) {
        TripInvitation invitation = invitationService.validateInvitation(token);
        return ResponseEntity.ok(ApiResponse.success(invitation));
    }

    @PostMapping("/{token}/accept")
    public ResponseEntity<ApiResponse<com.tripsync.auth.AuthResponse>> acceptInvitation(
            @PathVariable String token,
            @Valid @RequestBody InvitationAcceptRequest request) {
        com.tripsync.user.User user = invitationService.acceptInvitation(token, request);
        // Generate tokens for the new user
        // This would need to be implemented in AuthService
        return ResponseEntity.ok(ApiResponse.success(null, "Invitation accepted successfully"));
    }

    @PostMapping("/{token}/decline")
    public ResponseEntity<ApiResponse<Void>> declineInvitation(@PathVariable String token) {
        invitationService.declineInvitation(token);
        return ResponseEntity.ok(ApiResponse.success(null, "Invitation declined"));
    }
}
