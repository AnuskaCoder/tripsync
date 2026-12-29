package com.tripsync.expense;

import com.tripsync.auth.UserPrincipal;
import com.tripsync.common.ApiResponse;
import com.tripsync.common.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/trips/{tripId}/expenses")
@RequiredArgsConstructor
public class ExpenseController {

    private final ExpenseService expenseService;

    @PostMapping
    public ResponseEntity<ApiResponse<ExpenseResponse>> createExpense(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ExpenseCreateRequest request
    ) {
        ExpenseResponse response = expenseService.createExpense(principal.getUserId(), request);
        return ResponseEntity.status(201).body(ApiResponse.success(response, "Expense created successfully"));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<ExpenseResponse>>> getExpenses(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @PageableDefault(size = 20, sort = "expenseDate") Pageable pageable
    ) {
        PageResponse<ExpenseResponse> response = expenseService.getExpenses(tripId, principal.getUserId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/date-range")
    public ResponseEntity<ApiResponse<List<ExpenseResponse>>> getExpensesByDateRange(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime end
    ) {
        List<ExpenseResponse> response = expenseService.getExpensesByDateRange(tripId, principal.getUserId(), start, end);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{expenseId}")
    public ResponseEntity<ApiResponse<ExpenseResponse>> getExpense(
            @PathVariable UUID tripId,
            @PathVariable UUID expenseId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        ExpenseResponse response = expenseService.getExpense(tripId, expenseId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PutMapping("/{expenseId}")
    public ResponseEntity<ApiResponse<ExpenseResponse>> updateExpense(
            @PathVariable UUID tripId,
            @PathVariable UUID expenseId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ExpenseUpdateRequest request
    ) {
        ExpenseResponse response = expenseService.updateExpense(tripId, expenseId, principal.getUserId(), request);
        return ResponseEntity.ok(ApiResponse.success(response, "Expense updated successfully"));
    }

    @DeleteMapping("/{expenseId}")
    public ResponseEntity<ApiResponse<Void>> deleteExpense(
            @PathVariable UUID tripId,
            @PathVariable UUID expenseId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        expenseService.deleteExpense(tripId, expenseId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "Expense deleted successfully"));
    }

    @PutMapping("/{expenseId}/splits")
    public ResponseEntity<ApiResponse<Void>> updateSplits(
            @PathVariable UUID tripId,
            @PathVariable UUID expenseId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody List<SplitUpdateRequest> splits
    ) {
        expenseService.updateSplits(tripId, expenseId, principal.getUserId(), splits);
        return ResponseEntity.ok(ApiResponse.success(null, "Splits updated successfully"));
    }

    @PostMapping("/{expenseId}/splits/validate")
    public ResponseEntity<ApiResponse<SplitValidationResponse>> validateSplits(
            @PathVariable UUID tripId,
            @PathVariable UUID expenseId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody List<SplitUpdateRequest> splits
    ) {
        SplitValidationResponse response = expenseService.validateSplits(tripId, expenseId, principal.getUserId(), splits);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<ExpenseCategory>>> getCategories(@PathVariable UUID tripId) {
        List<ExpenseCategory> categories = expenseService.getCategories();
        return ResponseEntity.ok(ApiResponse.success(categories));
    }

    @PostMapping("/categories")
    public ResponseEntity<ApiResponse<ExpenseCategory>> createCategory(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody CreateCategoryRequest request
    ) {
        ExpenseCategory created = expenseService.createCategory(
                tripId, principal.getUserId(), request.name(), request.icon(), request.color());
        return ResponseEntity.status(201).body(ApiResponse.success(created, "Category created"));
    }

    public record CreateCategoryRequest(String name, String icon, String color) {}

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<PageResponse<ExpenseResponse>>> searchExpenses(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String query,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) UUID paidById,
            @RequestParam(required = false) Long minAmountMinor,
            @RequestParam(required = false) Long maxAmountMinor,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime start,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime end,
            @PageableDefault(size = 20, sort = "expenseDate") Pageable pageable
    ) {
        return ResponseEntity.ok(ApiResponse.success(expenseService.searchExpenses(
                tripId, principal.getUserId(), query, categoryId, paidById,
                minAmountMinor, maxAmountMinor, start, end, pageable)));
    }

    @GetMapping("/duplicates")
    public ResponseEntity<ApiResponse<List<ExpenseService.DuplicateGroup>>> findDuplicates(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                expenseService.findDuplicates(tripId, principal.getUserId())));
    }

    @GetMapping("/{expenseId}/audit")
    public ResponseEntity<ApiResponse<PageResponse<ExpenseService.AuditView>>> getExpenseAudit(
            @PathVariable UUID tripId,
            @PathVariable UUID expenseId,
            @AuthenticationPrincipal UserPrincipal principal,
            @PageableDefault(size = 20, sort = "changedAt") Pageable pageable
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                expenseService.getExpenseAudit(tripId, expenseId, principal.getUserId(), pageable)));
    }

    @PostMapping(value = "/{expenseId}/receipt", consumes = "multipart/form-data")
    public ResponseEntity<ApiResponse<ExpenseResponse>> uploadReceipt(
            @PathVariable UUID tripId,
            @PathVariable UUID expenseId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                expenseService.uploadReceipt(tripId, expenseId, principal.getUserId(), file), "Receipt uploaded"));
    }

    @PostMapping(value = "/ocr", consumes = "multipart/form-data")
    public ResponseEntity<ApiResponse<ExpenseService.OcrResult>> ocrReceipt(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                expenseService.ocrReceipt(tripId, principal.getUserId(), file)));
    }
}
