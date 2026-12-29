package com.tripsync.trip;

import com.tripsync.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/public/trips")
@RequiredArgsConstructor
public class PublicTripController {

    private final TripService tripService;

    @GetMapping("/{token}")
    public ResponseEntity<ApiResponse<TripService.PublicTripView>> getPublicTrip(@PathVariable String token) {
        return ResponseEntity.ok(ApiResponse.success(tripService.getPublicTrip(token)));
    }
}
