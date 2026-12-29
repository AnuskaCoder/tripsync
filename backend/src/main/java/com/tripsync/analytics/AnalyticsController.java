package com.tripsync.analytics;

import com.tripsync.auth.UserPrincipal;
import com.tripsync.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

@RestController
@RequestMapping("/v1/trips/{tripId}/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/overview")
    public ResponseEntity<ApiResponse<AnalyticsService.Overview>> getOverview(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(analyticsService.getOverview(tripId, principal.getUserId())));
    }

    @GetMapping(value = "/export.csv", produces = "text/csv")
    public ResponseEntity<byte[]> exportCsv(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal) {
        byte[] body = analyticsService.exportCsv(tripId, principal.getUserId()).getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename("trip-" + tripId + "-analytics.csv").build().toString())
                .body(body);
    }

    @GetMapping(value = "/export.pdf", produces = "application/pdf")
    public ResponseEntity<byte[]> exportPdf(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal) {
        byte[] body = analyticsService.exportPdf(tripId, principal.getUserId());
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename("trip-" + tripId + "-analytics.pdf").build().toString())
                .body(body);
    }

    @PostMapping("/post-trip-report")
    public ResponseEntity<ApiResponse<AnalyticsService.PostTripReport>> postTripReport(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(analyticsService.postTripReport(tripId, principal.getUserId())));
    }
}
