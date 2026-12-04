package com.tripsync.settlement;

import com.tripsync.auth.UserPrincipal;
import com.tripsync.common.ApiResponse;
import com.tripsync.common.PageResponse;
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
@RequestMapping("/api/trips/{tripId}/settlements")
@RequiredArgsConstructor
public class SettlementController {

    private final SettlementService settlementService;

    @GetMapping("/balances")
    public ResponseEntity<ApiResponse<SettlementEngine.SettlementResult>> getBalances(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        SettlementEngine.SettlementResult result = settlementService.getBalances(tripId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<SettlementResponse>>> getSettlements(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable
    ) {
        PageResponse<SettlementResponse> response = settlementService.getSettlements(tripId, principal.getUserId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/payments")
    public ResponseEntity<ApiResponse<PageResponse<PaymentResponse>>> getPayments(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @PageableDefault(size = 20, sort = "paymentDate") Pageable pageable
    ) {
        PageResponse<PaymentResponse> response = settlementService.getPayments(tripId, principal.getUserId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<SettlementResponse>> createSettlement(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SettlementCreateRequest request
    ) {
        SettlementResponse response = settlementService.createSettlement(tripId, principal.getUserId(), request);
        return ResponseEntity.status(201).body(ApiResponse.success(response, "Settlement request created"));
    }

    @PostMapping("/{settlementId}/confirm")
    public ResponseEntity<ApiResponse<SettlementResponse>> confirmSettlement(
            @PathVariable UUID tripId,
            @PathVariable UUID settlementId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SettlementConfirmRequest request
    ) {
        SettlementResponse response = settlementService.confirmSettlement(tripId, settlementId, principal.getUserId(), request);
        return ResponseEntity.ok(ApiResponse.success(response, "Settlement confirmed"));
    }

    @PostMapping("/{settlementId}/cancel")
    public ResponseEntity<ApiResponse<Void>> cancelSettlement(
            @PathVariable UUID tripId,
            @PathVariable UUID settlementId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        settlementService.cancelSettlement(tripId, settlementId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "Settlement cancelled"));
    }

    @PostMapping("/payments")
    public ResponseEntity<ApiResponse<PaymentResponse>> recordPayment(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PaymentCreateRequest request
    ) {
        PaymentResponse response = settlementService.recordPayment(tripId, principal.getUserId(), request);
        return ResponseEntity.status(201).body(ApiResponse.success(response, "Payment recorded"));
    }

    @PostMapping("/payments/{paymentId}/verify")
    public ResponseEntity<ApiResponse<PaymentResponse>> verifyPayment(
            @PathVariable UUID tripId,
            @PathVariable UUID paymentId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PaymentVerifyRequest request
    ) {
        PaymentResponse response = settlementService.verifyPayment(tripId, paymentId, principal.getUserId(), request);
        return ResponseEntity.ok(ApiResponse.success(response, request.getApproved() ? "Payment verified" : "Payment rejected"));
    }

    @PostMapping("/upi-intent")
    public ResponseEntity<ApiResponse<UpiIntentResponse>> generateUpiIntent(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpiIntentRequest request
    ) {
        SettlementEngine.UpiIntent intent = settlementService.generateUpiIntent(tripId, principal.getUserId(), request);
        UpiIntentResponse response = UpiIntentResponse.builder()
                .upiUrl(intent.getUpiUrl())
                .qrCodeData(intent.getQrCodeData())
                .build();
        return ResponseEntity.ok(ApiResponse.success(response));
    }
}