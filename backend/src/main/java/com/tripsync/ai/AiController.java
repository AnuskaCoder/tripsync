package com.tripsync.ai;

import com.tripsync.auth.UserPrincipal;
import com.tripsync.common.ApiResponse;
import com.tripsync.common.PageResponse;
import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.ai.RecommendationStatus;
import com.tripsync.trip.Trip;
import com.tripsync.trip.TripItinerary;
import com.tripsync.trip.TripItineraryRepository;
import com.tripsync.trip.TripParticipantRepository;
import com.tripsync.trip.TripRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/trips/{tripId}/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiCopilotService aiCopilotService;
    private final AiRecommendationRepository recommendationRepository;
    private final AiConversationRepository conversationRepository;
    private final TripPreferencesRepository preferencesRepository;
    private final TripItineraryRepository itineraryRepository;
    private final TripRepository tripRepository;
    private final TripParticipantRepository participantRepository;

    private void verifyTripAccess(UUID tripId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        if (trip.getCreator().getId().equals(userId)) {
            return;
        }
        participantRepository.findByTripIdAndUserId(tripId, userId)
                .filter(p -> p.isActive())
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED));
    }

    // ============================================
    // ITINERARY
    // ============================================

    @PostMapping("/itinerary/generate")
    public ResponseEntity<ApiResponse<TripItinerary>> generateItinerary(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AiCopilotService.ItineraryGenerationRequest request
    ) {
        TripItinerary itinerary = aiCopilotService.generateItinerary(tripId, principal.getUserId(), request);
        return ResponseEntity.status(201).body(ApiResponse.success(itinerary, "Itinerary generated successfully"));
    }

    @GetMapping("/itinerary")
    public ResponseEntity<ApiResponse<List<TripItinerary>>> getItineraries(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        verifyTripAccess(tripId, principal.getUserId());
        List<TripItinerary> itineraries = itineraryRepository.findByTripId(tripId);
        return ResponseEntity.ok(ApiResponse.success(itineraries));
    }

    @GetMapping("/itinerary/active")
    public ResponseEntity<ApiResponse<TripItinerary>> getActiveItinerary(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        verifyTripAccess(tripId, principal.getUserId());
        TripItinerary itinerary = itineraryRepository.findActiveByTripId(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "No active itinerary"));
        return ResponseEntity.ok(ApiResponse.success(itinerary));
    }

    @PutMapping("/itinerary/{itineraryId}/activate")
    public ResponseEntity<ApiResponse<TripItinerary>> activateItinerary(
            @PathVariable UUID tripId,
            @PathVariable UUID itineraryId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        verifyTripAccess(tripId, principal.getUserId());
        TripItinerary itinerary = itineraryRepository.findByIdAndTripId(itineraryId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Itinerary not found"));
        
        // Deactivate current active
        itineraryRepository.findActiveByTripId(tripId).ifPresent(active -> {
            active.setActive(false);
            itineraryRepository.save(active);
        });
        
        itinerary.setActive(true);
        itineraryRepository.save(itinerary);
        
        return ResponseEntity.ok(ApiResponse.success(itinerary, "Itinerary activated"));
    }

    // ============================================
    // EXPENSE CATEGORIZATION
    // ============================================

    @PostMapping("/categorize-expense")
    public ResponseEntity<ApiResponse<CategorizeResponse>> categorizeExpense(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CategorizeRequest request
    ) {
        verifyTripAccess(tripId, principal.getUserId());
        String category = aiCopilotService.categorizeExpense(
                request.title(), request.description(), request.amountMinor(), request.currency()
        );
        return ResponseEntity.ok(ApiResponse.success(new CategorizeResponse(category)));
    }

    // ============================================
    // RECOMMENDATIONS
    // ============================================

    @PostMapping("/recommendations/generate")
    public ResponseEntity<ApiResponse<List<AiRecommendation>>> generateRecommendations(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        List<AiRecommendation> recommendations = aiCopilotService.generateRecommendations(tripId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(recommendations, "Recommendations generated"));
    }

    @GetMapping("/recommendations")
    public ResponseEntity<ApiResponse<List<AiRecommendation>>> getRecommendations(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) RecommendationStatus status
    ) {
        verifyTripAccess(tripId, principal.getUserId());
        List<AiRecommendation> recommendations;
        if (status != null) {
            recommendations = recommendationRepository.findByTripIdAndStatus(tripId, status);
        } else {
            recommendations = recommendationRepository.findByTripId(tripId);
        }
        return ResponseEntity.ok(ApiResponse.success(recommendations));
    }

    @PostMapping("/recommendations/{recommendationId}/apply")
    public ResponseEntity<ApiResponse<AiRecommendation>> applyRecommendation(
            @PathVariable UUID tripId,
            @PathVariable UUID recommendationId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        AiRecommendation rec = aiCopilotService.applyRecommendation(tripId, recommendationId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(rec, "Recommendation applied"));
    }

    @PostMapping("/recommendations/{recommendationId}/dismiss")
    public ResponseEntity<ApiResponse<AiRecommendation>> dismissRecommendation(
            @PathVariable UUID tripId,
            @PathVariable UUID recommendationId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        AiRecommendation rec = aiCopilotService.dismissRecommendation(tripId, recommendationId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(rec, "Recommendation dismissed"));
    }

    // ============================================
    // CHAT / COPILOT
    // ============================================

    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<AiCopilotService.AiChatResponse>> chat(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ChatRequest request
    ) {
        AiCopilotService.AiChatResponse response = aiCopilotService.chat(
                tripId, principal.getUserId(), request.message(),
                request.conversationId() == null ? null : request.conversationId().toString()
        );
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/conversations")
    public ResponseEntity<ApiResponse<List<AiConversation>>> getConversations(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        verifyTripAccess(tripId, principal.getUserId());
        List<AiConversation> conversations = conversationRepository.findByTripIdAndUserId(tripId, principal.getUserId())
                .stream().toList();
        return ResponseEntity.ok(ApiResponse.success(conversations));
    }

    // ============================================
    // PREFERENCES
    // ============================================

    @GetMapping("/preferences")
    public ResponseEntity<ApiResponse<TripPreferences>> getPreferences(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        verifyTripAccess(tripId, principal.getUserId());
        TripPreferences prefs = preferencesRepository.findByTripId(tripId)
                .orElseGet(() -> TripPreferences.builder().trip(Trip.builder().id(tripId).build()).preferencesJson("{}").build());
        return ResponseEntity.ok(ApiResponse.success(prefs));
    }

    @PutMapping("/preferences")
    public ResponseEntity<ApiResponse<TripPreferences>> updatePreferences(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PreferencesUpdateRequest request
    ) {
        verifyTripAccess(tripId, principal.getUserId());
        TripPreferences prefs = preferencesRepository.findByTripId(tripId)
                .orElseGet(() -> {
                    Trip trip = Trip.builder().id(tripId).build();
                    return TripPreferences.builder().trip(trip).preferencesJson("{}").build();
                });
        
        prefs.setPreferencesJson(request.preferencesJson());
        preferencesRepository.save(prefs);
        
        return ResponseEntity.ok(ApiResponse.success(prefs, "Preferences updated"));
    }

    // ============================================
    // REQUEST/RESPONSE CLASSES
    // ============================================

    public record CategorizeRequest(
        String title,
        String description,
        Long amountMinor,
        String currency
    ) {}

    public record CategorizeResponse(String category) {}

    public record ChatRequest(
        String message,
        UUID conversationId
    ) {}

    public record PreferencesUpdateRequest(
        String preferencesJson
    ) {}
}