package com.tripsync.travel;

import com.tripsync.auth.UserPrincipal;
import com.tripsync.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/v1/trips/{tripId}/travel")
@RequiredArgsConstructor
public class TravelController {

    private final TravelService travelService;

    @GetMapping("/places")
    public ResponseEntity<ApiResponse<PlaceListResponse>> places(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam String origin,
            @RequestParam String destination,
            @RequestParam(defaultValue = "point_of_interest") String keywords) {
        return ResponseEntity.ok(ApiResponse.success(travelService.places(origin, destination, keywords)));
    }

    @PostMapping("/routes")
    public ResponseEntity<ApiResponse<RouteView>> route(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody RouteRequest request) {
        RouteView route = travelService.route(request.origin(), request.destination(), request.mode(), request.departureTime());
        return ResponseEntity.ok(ApiResponse.success(route));
    }

    @GetMapping("/weather")
    public ResponseEntity<ApiResponse<WeatherView>> weather(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam Double latitude,
            @RequestParam Double longitude,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(ApiResponse.success(travelService.weather(latitude, longitude, date)));
    }

    @PostMapping("/elevation")
    public ResponseEntity<ApiResponse<ElevationView>> elevation(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody java.util.List<double[]> points) {
        return ResponseEntity.ok(ApiResponse.success(travelService.elevation(points)));
    }

    @GetMapping("/distance")
    public ResponseEntity<ApiResponse<Map<String, Double>>> distance(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam double lat1,
            @RequestParam double lon1,
            @RequestParam double lat2,
            @RequestParam double lon2) {
        double km = com.tripsync.travel.HaversineUtils.distanceKm(lat1, lon1, lat2, lon2);
        return ResponseEntity.ok(ApiResponse.success(java.util.Map.of("distanceKm", Math.round(km * 1000.0) / 1000.0)));
    }

    public record RouteRequest(String origin, String destination, String mode, String departureTime) {}
}
