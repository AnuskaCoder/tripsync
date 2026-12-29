package com.tripsync.trip;

import com.tripsync.common.ApiResponse;
import com.tripsync.common.PageResponse;
import com.tripsync.auth.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import com.tripsync.common.TripStatus;

import java.util.UUID;

@RestController
@RequestMapping("/v1/trips")
@RequiredArgsConstructor
public class TripController {

    private final TripService tripService;

    @PostMapping
    public ResponseEntity<ApiResponse<TripResponse>> createTrip(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody TripCreateRequest request) {
        TripResponse response = tripService.createTrip(principal.getUserId(), request);
        return ResponseEntity.ok(ApiResponse.success(response, "Trip created successfully"));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<TripResponse>>> getMyTrips(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.fromString(sortDir), sortBy));
        PageResponse<TripResponse> response = tripService.getMyTrips(principal.getUserId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/created")
    public ResponseEntity<ApiResponse<PageResponse<TripResponse>>> getCreatedTrips(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        PageResponse<TripResponse> response = tripService.getCreatedTrips(principal.getUserId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{tripId}")
    public ResponseEntity<ApiResponse<TripResponse>> getTrip(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId) {
        TripResponse response = tripService.getTrip(tripId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PatchMapping("/{tripId}")
    public ResponseEntity<ApiResponse<TripResponse>> updateTrip(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @Valid @RequestBody TripUpdateRequest request) {
        TripResponse response = tripService.updateTrip(tripId, principal.getUserId(), request);
        return ResponseEntity.ok(ApiResponse.success(response, "Trip updated successfully"));
    }

    @DeleteMapping("/{tripId}")
    public ResponseEntity<ApiResponse<Void>> deleteTrip(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId) {
        tripService.deleteTrip(tripId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "Trip archived successfully"));
    }

    @PatchMapping("/{tripId}/status")
    public ResponseEntity<ApiResponse<TripResponse>> updateTripStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @RequestParam TripStatus status) {
        TripResponse response = tripService.updateTripStatus(tripId, principal.getUserId(), status);
        return ResponseEntity.ok(ApiResponse.success(response, "Trip status updated"));
    }

    @GetMapping("/{tripId}/summary")
    public ResponseEntity<ApiResponse<TripDashboardSummary>> getTripDashboard(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId) {
        TripDashboardSummary response = tripService.getTripDashboard(tripId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/{tripId}/duplicate")
    public ResponseEntity<ApiResponse<TripResponse>> duplicateTrip(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId) {
        return ResponseEntity.status(201).body(ApiResponse.success(
                tripService.duplicateTrip(tripId, principal.getUserId()), "Trip duplicated"));
    }

    @PostMapping("/{tripId}/cancel")
    public ResponseEntity<ApiResponse<TripResponse>> cancelTrip(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId) {
        return ResponseEntity.ok(ApiResponse.success(
                tripService.cancelTrip(tripId, principal.getUserId()), "Trip cancelled"));
    }

    @GetMapping("/{tripId}/announcements")
    public ResponseEntity<ApiResponse<PageResponse<TripService.AnnouncementView>>> getAnnouncements(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.success(
                tripService.getAnnouncements(tripId, principal.getUserId(), pageable)));
    }

    @PostMapping("/{tripId}/announcements")
    public ResponseEntity<ApiResponse<TripService.AnnouncementView>> createAnnouncement(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @Valid @RequestBody TripService.AnnouncementRequest request) {
        return ResponseEntity.status(201).body(ApiResponse.success(
                tripService.createAnnouncement(tripId, principal.getUserId(), request), "Announcement posted"));
    }

    @PatchMapping("/{tripId}/share")
    public ResponseEntity<ApiResponse<TripService.ShareView>> updateShare(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID tripId,
            @RequestBody TripService.ShareRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                tripService.updateShare(tripId, principal.getUserId(), request), "Share settings updated"));
    }
}