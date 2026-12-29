package com.tripsync.trip;

import com.tripsync.auth.UserPrincipal;
import com.tripsync.common.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.UUID;

@RestController
@RequestMapping("/v1/trips/{tripId}/ai")
@RequiredArgsConstructor
public class ItineraryController {

    private final ItineraryService itineraryService;

    @PostMapping("/itinerary")
    public ResponseEntity<ApiResponse<ItineraryService.ItineraryView>> createItinerary(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ItineraryService.CreateItineraryRequest request) {
        return ResponseEntity.status(201).body(ApiResponse.success(
                itineraryService.createItinerary(tripId, principal.getUserId(), request), "Itinerary created"));
    }

    @PostMapping("/itinerary/{itineraryId}/days")
    public ResponseEntity<ApiResponse<ItineraryService.DayView>> createDay(
            @PathVariable UUID tripId, @PathVariable UUID itineraryId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ItineraryService.DayRequest request) {
        return ResponseEntity.status(201).body(ApiResponse.success(
                itineraryService.createDay(tripId, itineraryId, principal.getUserId(), request), "Day created"));
    }

    @PutMapping("/itinerary/{itineraryId}/days/{dayId}")
    public ResponseEntity<ApiResponse<ItineraryService.DayView>> updateDay(
            @PathVariable UUID tripId, @PathVariable UUID itineraryId, @PathVariable UUID dayId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ItineraryService.DayRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                itineraryService.updateDay(tripId, itineraryId, dayId, principal.getUserId(), request), "Day updated"));
    }

    @DeleteMapping("/itinerary/{itineraryId}/days/{dayId}")
    public ResponseEntity<ApiResponse<Void>> deleteDay(
            @PathVariable UUID tripId, @PathVariable UUID itineraryId, @PathVariable UUID dayId,
            @AuthenticationPrincipal UserPrincipal principal) {
        itineraryService.deleteDay(tripId, itineraryId, dayId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "Day deleted"));
    }

    @PostMapping("/itinerary/{itineraryId}/days/{dayId}/activities")
    public ResponseEntity<ApiResponse<ItineraryService.ActivityView>> createActivity(
            @PathVariable UUID tripId, @PathVariable UUID itineraryId, @PathVariable UUID dayId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ItineraryService.ActivityRequest request) {
        return ResponseEntity.status(201).body(ApiResponse.success(
                itineraryService.createActivity(tripId, itineraryId, dayId, principal.getUserId(), request), "Activity created"));
    }

    @PutMapping("/itinerary/{itineraryId}/activities/{activityId}")
    public ResponseEntity<ApiResponse<ItineraryService.ActivityView>> updateActivity(
            @PathVariable UUID tripId, @PathVariable UUID itineraryId, @PathVariable UUID activityId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ItineraryService.ActivityRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                itineraryService.updateActivity(tripId, itineraryId, activityId, principal.getUserId(), request), "Activity updated"));
    }

    @DeleteMapping("/itinerary/{itineraryId}/activities/{activityId}")
    public ResponseEntity<ApiResponse<Void>> deleteActivity(
            @PathVariable UUID tripId, @PathVariable UUID itineraryId, @PathVariable UUID activityId,
            @AuthenticationPrincipal UserPrincipal principal) {
        itineraryService.deleteActivity(tripId, itineraryId, activityId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "Activity deleted"));
    }

    @PostMapping("/itinerary/{itineraryId}/days/{dayId}/regenerate")
    public ResponseEntity<ApiResponse<ItineraryService.DayView>> regenerateDay(
            @PathVariable UUID tripId, @PathVariable UUID itineraryId, @PathVariable UUID dayId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) ItineraryService.RegenerateRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                itineraryService.regenerateDay(tripId, itineraryId, dayId, principal.getUserId(), request), "Day regenerated"));
    }

    @PutMapping("/activities/{activityId}/progress")
    public ResponseEntity<ApiResponse<ActivityProgress>> updateProgress(
            @PathVariable UUID tripId, @PathVariable UUID activityId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ItineraryService.ProgressRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                itineraryService.updateProgress(tripId, activityId, principal.getUserId(), request), "Progress updated"));
    }

    @PostMapping("/activities/{activityId}/check-in")
    public ResponseEntity<ApiResponse<ActivityProgress>> checkIn(
            @PathVariable UUID tripId, @PathVariable UUID activityId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) ItineraryService.CheckInRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                itineraryService.checkIn(tripId, activityId, principal.getUserId(), request), "Checked in"));
    }

    @GetMapping("/progress")
    public ResponseEntity<ApiResponse<ItineraryService.ProgressView>> getProgress(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(
                itineraryService.getProgress(tripId, principal.getUserId())));
    }

    @GetMapping("/daily-summary")
    public ResponseEntity<ApiResponse<ItineraryService.DailySummaryView>> getDailySummary(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(ApiResponse.success(
                itineraryService.getDailySummary(tripId, principal.getUserId(), date)));
    }
}
