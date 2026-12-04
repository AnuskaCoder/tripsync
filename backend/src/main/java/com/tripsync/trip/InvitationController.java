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

