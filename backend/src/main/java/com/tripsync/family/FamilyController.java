package com.tripsync.family;

import com.tripsync.common.ApiResponse;
import com.tripsync.auth.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/trips/{tripId}/families")
@RequiredArgsConstructor
public class FamilyController {

    private final FamilyService familyService;

    @PostMapping
    public ResponseEntity<ApiResponse<FamilyResponse>> createFamily(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @Valid @RequestBody FamilyCreateRequest request) {
        FamilyResponse response = familyService.createFamily(tripId, principal.getUserId(), request);
        return ResponseEntity.ok(ApiResponse.success(response, "Family created successfully"));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<FamilyResponse>>> getFamilies(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId) {
        List<FamilyResponse> response = familyService.getFamiliesByTrip(tripId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{familyId}")
    public ResponseEntity<ApiResponse<FamilyResponse>> getFamily(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @PathVariable UUID familyId) {
        FamilyResponse response = familyService.getFamily(familyId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PatchMapping("/{familyId}")
    public ResponseEntity<ApiResponse<FamilyResponse>> updateFamily(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @PathVariable UUID familyId,
            @Valid @RequestBody FamilyUpdateRequest request) {
        FamilyResponse response = familyService.updateFamily(familyId, principal.getUserId(), request);
        return ResponseEntity.ok(ApiResponse.success(response, "Family updated successfully"));
    }

    @DeleteMapping("/{familyId}")
    public ResponseEntity<ApiResponse<Void>> deleteFamily(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @PathVariable UUID familyId) {
        familyService.deleteFamily(familyId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "Family deleted successfully"));
    }

    @PostMapping("/{familyId}/members")
    public ResponseEntity<ApiResponse<FamilyMemberResponse>> addMember(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @PathVariable UUID familyId,
            @Valid @RequestBody FamilyMemberAddRequest request) {
        FamilyMemberResponse response = familyService.addMember(familyId, principal.getUserId(), request);
        return ResponseEntity.ok(ApiResponse.success(response, "Member added successfully"));
    }

    @DeleteMapping("/{familyId}/members/{memberUserId}")
    public ResponseEntity<ApiResponse<Void>> removeMember(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @PathVariable UUID familyId,
            @PathVariable UUID memberUserId) {
        familyService.removeMember(familyId, memberUserId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "Member removed successfully"));
    }

    @PatchMapping("/{familyId}/members/{memberUserId}")
    public ResponseEntity<ApiResponse<FamilyMemberResponse>> updateMember(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @PathVariable UUID familyId,
            @PathVariable UUID memberUserId,
            @RequestBody FamilyService.MemberUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                familyService.updateMember(familyId, memberUserId, principal.getUserId(), request), "Member updated successfully"));
    }

    @GetMapping("/{familyId}/summary")
    public ResponseEntity<ApiResponse<FamilyService.FamilySummaryView>> getFamilySummary(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @PathVariable UUID familyId) {
        return ResponseEntity.ok(ApiResponse.success(
                familyService.getFamilySummary(tripId, familyId, principal.getUserId())));
    }

    @GetMapping("/summaries")
    public ResponseEntity<ApiResponse<List<FamilyService.FamilySummaryView>>> getFamilySummaries(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId) {
        return ResponseEntity.ok(ApiResponse.success(
                familyService.getFamilySummaries(tripId, principal.getUserId())));
    }
}
