package com.tripsync.trip;

import com.tripsync.common.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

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
        invitationService.acceptInvitation(token, request);
        return ResponseEntity.ok(ApiResponse.success(null, "Invitation accepted successfully"));
    }

    @PostMapping("/{token}/decline")
    public ResponseEntity<ApiResponse<Void>> declineInvitation(@PathVariable String token) {
        invitationService.declineInvitation(token);
        return ResponseEntity.ok(ApiResponse.success(null, "Invitation declined"));
    }
}
