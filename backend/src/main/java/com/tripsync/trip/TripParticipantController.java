package com.tripsync.trip;

import com.tripsync.common.ApiResponse;
import com.tripsync.common.PageResponse;
import com.tripsync.auth.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/trips/{tripId}/participants")
@RequiredArgsConstructor
public class TripParticipantController {

    private final TripParticipantService tripParticipantService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<TripParticipantResponse>>> getParticipants(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("joinedAt"));
        PageResponse<TripParticipantResponse> response = tripParticipantService.getParticipants(tripId, principal.getUserId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PatchMapping("/{participantUserId}")
    public ResponseEntity<ApiResponse<TripParticipantResponse>> updateParticipantRole(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @PathVariable UUID participantUserId,
            @Valid @RequestBody ParticipantRoleUpdateRequest request) {
        TripParticipantResponse response = tripParticipantService.updateRole(tripId, principal.getUserId(), participantUserId, request.getRole());
        return ResponseEntity.ok(ApiResponse.success(response, "Participant role updated"));
    }

    @DeleteMapping("/{participantUserId}")
    public ResponseEntity<ApiResponse<Void>> removeParticipant(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @PathVariable UUID participantUserId) {
        tripParticipantService.removeParticipant(tripId, principal.getUserId(), participantUserId);
        return ResponseEntity.ok(ApiResponse.success(null, "Participant removed"));
    }
}
