package com.tripsync.expense;

import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.common.PageResponse;
import com.tripsync.common.audit.ExpenseAuditLog;
import com.tripsync.common.audit.ExpenseAuditLogRepository;
import com.tripsync.family.Family;
import com.tripsync.family.FamilyRepository;
import com.tripsync.splitting.SplitEngine;
import com.tripsync.trip.Trip;
import com.tripsync.trip.TripParticipant;
import com.tripsync.trip.TripParticipantRepository;
import com.tripsync.trip.TripRepository;
import com.tripsync.trip.ParticipantRole;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ExpenseService {

    private static final Logger log = LoggerFactory.getLogger(ExpenseService.class);

    private final ExpenseRepository expenseRepository;
    private final ExpenseSplitRepository splitRepository;
    private final ExpenseCategoryRepository categoryRepository;
    private final ExpenseAuditLogRepository auditLogRepository;
    private final TripRepository tripRepository;
    private final TripParticipantRepository participantRepository;
    private final FamilyRepository familyRepository;
    private final UserRepository userRepository;
    private final SplitEngine splitEngine;
    private final com.tripsync.media.MediaService mediaService;
    private final com.tripsync.ai.provider.AiProviderFactory aiProviderFactory;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;
    private final com.tripsync.notification.NotificationService notificationService;

    public record AuditView(UUID id, UUID expenseId, UUID changedById, String changedByName,
                            String fieldName, String oldValue, String newValue, OffsetDateTime changedAt) {}

    public record DuplicateGroup(Long amountMinor, String currency, UUID paidById, String paidByName,
                                 List<UUID> expenseIds, List<String> titles) {}

    public record OcrResult(String title, Long amountMinor, String currency, String date,
                            String categoryName, String merchant) {}

    @Transactional
    public ExpenseResponse createExpense(UUID userId, ExpenseCreateRequest request) {
        Trip trip = tripRepository.findById(request.getTripId())
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));

        checkTripAccess(trip, userId);

        ExpenseCategory category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.VALIDATION_FAILED, "Category not found"));

        User paidBy = userRepository.findById(request.getPaidBy())
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.USER_NOT_FOUND));

        User createdBy = userRepository.findById(userId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.USER_NOT_FOUND));

        // Verify payer is a participant
        if (!participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(request.getTripId(), request.getPaidBy())) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED, "Payer must be a trip participant");
        }

        // Get active participants and families
        List<TripParticipant> participants = participantRepository.findActiveByTripId(request.getTripId());
        List<Family> families = familyRepository.findByTripId(request.getTripId());

        // Get excluded participants (those not benefiting)
        Set<UUID> excludedIds = request.getExcludedParticipantIds() != null
                ? new HashSet<>(request.getExcludedParticipantIds())
                : new HashSet<>();

        // Calculate splits using split engine
        List<ExpenseSplit> splits;
        try {
            SplitEngine.SplitResult result = splitEngine.calculateSplits(
                    request.getAmountMinor(),
                    request.getSplitMethod(),
                    participants,
                    families,
                    toExpenseSplits(request.getCustomSplits()),
                    request.getPaidBy(),
                    excludedIds
            );
            splits = result.getSplits();
        } catch (SplitEngine.SplitValidationException e) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.SPLIT_VALIDATION_FAILED, e.getMessage());
        }

        // Validate payer is a beneficiary (unless explicitly excluded)
        boolean payerIsBeneficiary = splits.stream()
                .anyMatch(s -> s.getBeneficiaryType() == BeneficiaryType.USER
                        && s.getBeneficiaryId().equals(request.getPaidBy())
                        && !s.isExcluded());

        if (!payerIsBeneficiary && !excludedIds.contains(request.getPaidBy())) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.PAYER_NOT_BENEFICIARY,
                    "Payer must be a beneficiary unless explicitly excluded");
        }

        Expense expense = new Expense();
        expense.setTrip(trip);
        expense.setTitle(request.getTitle());
        expense.setAmountMinor(request.getAmountMinor());
        expense.setCurrency(request.getCurrency());
        expense.setCategory(category);
        expense.setDescription(request.getDescription());
        expense.setExpenseDate(request.getExpenseDate());
        expense.setPaidBy(paidBy);
        expense.setCreatedBy(createdBy);
        expense.setSplitMethod(request.getSplitMethod());
        expense.setReceiptUrl(request.getReceiptUrl());
        expense.setStatus(ExpenseStatus.CONFIRMED);

        expense = expenseRepository.save(expense);

        // Save splits
        for (ExpenseSplit split : splits) {
            split.setExpense(expense);
            splitRepository.save(split);
        }

        // Audit log
        auditLog(expense, userId, "CREATED", null, expense.getTitle());

        notificationService.notifyTripMembers(trip, userId,
                com.tripsync.notification.NotificationType.NEW_EXPENSE,
                "New expense added",
                paidBy.getFullName() + " added \"" + expense.getTitle() + "\" (" + expense.getAmountMinor() + " " + expense.getCurrency() + ")",
                expense.getId());

        log.info("Expense created: {} by user {}", expense.getId(), userId);
        return toResponse(expense);
    }

    public ExpenseResponse getExpense(UUID tripId, UUID expenseId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Expense expense = expenseRepository.findByIdAndTripIdAndDeletedAtIsNull(expenseId, tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.EXPENSE_NOT_FOUND));

        return toResponse(expense);
    }

    public PageResponse<ExpenseResponse> getExpenses(UUID tripId, UUID userId, Pageable pageable) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Page<Expense> expenses = expenseRepository.findByTripId(tripId, pageable);
        return PageResponse.of(expenses.map(this::toResponse));
    }

    public List<ExpenseResponse> getExpensesByDateRange(UUID tripId, UUID userId, OffsetDateTime start, OffsetDateTime end) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        return expenseRepository.findByTripIdAndDateRange(tripId, start, end).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ExpenseResponse updateExpense(UUID tripId, UUID expenseId, UUID userId, ExpenseUpdateRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Expense expense = expenseRepository.findByIdAndTripIdAndDeletedAtIsNull(expenseId, tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.EXPENSE_NOT_FOUND));

        // Check if user is creator or organizer
        TripParticipant currentUser = participantRepository.findByTripIdAndUserId(tripId, userId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED));
        if (currentUser.getRole() != ParticipantRole.CREATOR && currentUser.getRole() != ParticipantRole.ORGANIZER) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ORGANIZER_REQUIRED);
        }

        // Audit old values before updating
        if (request.getTitle() != null && !request.getTitle().equals(expense.getTitle())) {
            auditLog(expense, userId, "title", expense.getTitle(), request.getTitle());
            expense.setTitle(request.getTitle());
        }
        if (request.getAmountMinor() != null && !request.getAmountMinor().equals(expense.getAmountMinor())) {
            auditLog(expense, userId, "amountMinor", expense.getAmountMinor().toString(), request.getAmountMinor().toString());
            expense.setAmountMinor(request.getAmountMinor());
        }
        if (request.getCategoryId() != null && !request.getCategoryId().equals(expense.getCategory().getId())) {
            ExpenseCategory category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.VALIDATION_FAILED, "Category not found"));
            auditLog(expense, userId, "category", expense.getCategory().getName(), category.getName());
            expense.setCategory(category);
        }
        if (request.getDescription() != null) {
            auditLog(expense, userId, "description", expense.getDescription(), request.getDescription());
            expense.setDescription(request.getDescription());
        }
        if (request.getExpenseDate() != null && !request.getExpenseDate().equals(expense.getExpenseDate())) {
            auditLog(expense, userId, "expenseDate", expense.getExpenseDate().toString(), request.getExpenseDate().toString());
            expense.setExpenseDate(request.getExpenseDate());
        }
        if (request.getPaidBy() != null && !request.getPaidBy().equals(expense.getPaidBy().getId())) {
            User newPayer = userRepository.findById(request.getPaidBy())
                    .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.USER_NOT_FOUND));
            if (!participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(tripId, request.getPaidBy())) {
                throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED, "Payer must be a trip participant");
            }
            auditLog(expense, userId, "paidBy", expense.getPaidBy().getFullName(), newPayer.getFullName());
            expense.setPaidBy(newPayer);
        }
        if (request.getSplitMethod() != null && !request.getSplitMethod().equals(expense.getSplitMethod())) {
            auditLog(expense, userId, "splitMethod", expense.getSplitMethod().name(), request.getSplitMethod().name());
            expense.setSplitMethod(request.getSplitMethod());
        }
        if (request.getReceiptUrl() != null) {
            auditLog(expense, userId, "receiptUrl", expense.getReceiptUrl(), request.getReceiptUrl());
            expense.setReceiptUrl(request.getReceiptUrl());
        }
        if (request.getStatus() != null && !request.getStatus().equals(expense.getStatus())) {
            auditLog(expense, userId, "status", expense.getStatus().name(), request.getStatus().name());
            expense.setStatus(request.getStatus());
        }

        // Recalculate splits if amount, method, or payer changed
        boolean recalcSplits = request.getAmountMinor() != null
                || request.getSplitMethod() != null
                || request.getPaidBy() != null;

        if (recalcSplits) {
            List<TripParticipant> participants = participantRepository.findActiveByTripId(tripId);
            List<Family> families = familyRepository.findByTripId(tripId);
            Set<UUID> excludedIds = expense.getSplits().stream()
                    .filter(ExpenseSplit::isExcluded)
                    .map(s -> s.getBeneficiaryType() == BeneficiaryType.USER ? s.getBeneficiaryId() : null)
                    .filter(Objects::nonNull)
                    .collect(Collectors.toSet());

            try {
                SplitEngine.SplitResult result = splitEngine.calculateSplits(
                        expense.getAmountMinor(),
                        expense.getSplitMethod(),
                        participants,
                        families,
                        expense.getSplits().stream().toList(),
                        expense.getPaidBy().getId(),
                        excludedIds
                );
                // Replace splits
                splitRepository.deleteByExpenseId(expenseId);
                for (ExpenseSplit split : result.getSplits()) {
                    split.setExpense(expense);
                    splitRepository.save(split);
                }
                expense.setSplits(new HashSet<>(result.getSplits()));
            } catch (SplitEngine.SplitValidationException e) {
                throw new TripSyncException(com.tripsync.common.ErrorCode.SPLIT_VALIDATION_FAILED, e.getMessage());
            }
        }

        expense = expenseRepository.save(expense);
        return toResponse(expense);
    }

    @Transactional
    public void deleteExpense(UUID tripId, UUID expenseId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Expense expense = expenseRepository.findByIdAndTripIdAndDeletedAtIsNull(expenseId, tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.EXPENSE_NOT_FOUND));

        // Check if user is creator or organizer
        TripParticipant currentUser = participantRepository.findByTripIdAndUserId(tripId, userId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED));
        if (currentUser.getRole() != ParticipantRole.CREATOR && currentUser.getRole() != ParticipantRole.ORGANIZER) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ORGANIZER_REQUIRED);
        }

        expense.setDeletedAt(OffsetDateTime.now());
        expense.setStatus(ExpenseStatus.CANCELLED);
        expenseRepository.save(expense);

        auditLog(expense, userId, "DELETED", expense.getTitle(), null);
        log.info("Expense deleted: {} by user {}", expenseId, userId);
    }

    @Transactional
    public void updateSplits(UUID tripId, UUID expenseId, UUID userId, List<SplitUpdateRequest> splits) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Expense expense = expenseRepository.findByIdAndTripIdAndDeletedAtIsNull(expenseId, tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.EXPENSE_NOT_FOUND));

        // Validate totals
        long totalAllocated = splits.stream()
                .filter(s -> !s.isExcluded())
                .mapToLong(SplitUpdateRequest::getAmountMinor)
                .sum();

        if (totalAllocated != expense.getAmountMinor()) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.SPLIT_VALIDATION_FAILED,
                    "Split amounts (" + totalAllocated + ") must equal expense amount (" + expense.getAmountMinor() + ")");
        }

        // Validate all beneficiaries exist and are active
        List<TripParticipant> participants = participantRepository.findActiveByTripId(tripId);
        List<Family> families = familyRepository.findByTripId(tripId);

        for (SplitUpdateRequest s : splits) {
            if (s.getBeneficiaryType() == BeneficiaryType.USER) {
                TripParticipant tp = participants.stream()
                        .filter(p -> p.getUser().getId().equals(s.getBeneficiaryId()))
                        .findFirst()
                        .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.SPLIT_BENEFICIARY_INVALID,
                                "Invalid user beneficiary: " + s.getBeneficiaryId()));
                if (!tp.isActive()) {
                    throw new TripSyncException(com.tripsync.common.ErrorCode.SPLIT_BENEFICIARY_INVALID,
                            "User is not an active participant: " + s.getBeneficiaryId());
                }
            } else {
                Family family = families.stream()
                        .filter(f -> f.getId().equals(s.getBeneficiaryId()))
                        .findFirst()
                        .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.SPLIT_BENEFICIARY_INVALID,
                                "Family not found: " + s.getBeneficiaryId()));
            }
        }

        // Delete old splits and create new ones
        splitRepository.deleteByExpenseId(expenseId);
        for (SplitUpdateRequest s : splits) {
            ExpenseSplit split = ExpenseSplit.builder()
                    .expense(expense)
                    .beneficiaryType(s.getBeneficiaryType())
                    .beneficiaryId(s.getBeneficiaryId())
                    .amountMinor(s.getAmountMinor())
                    .weight(s.getWeight())
                    .percentage(s.getPercentage())
                    .isExcluded(s.isExcluded())
                    .build();
            splitRepository.save(split);
        }

        auditLog(expense, userId, "SPLITS_UPDATED", "Old splits replaced", "New splits: " + splits.size());
        log.info("Expense splits updated: {} by user {}", expenseId, userId);
    }

    public SplitValidationResponse validateSplits(UUID tripId, UUID expenseId, UUID userId, List<SplitUpdateRequest> splits) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Expense expense = expenseRepository.findByIdAndTripIdAndDeletedAtIsNull(expenseId, tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.EXPENSE_NOT_FOUND));

        long totalAllocated = splits.stream()
                .filter(s -> !s.isExcluded())
                .mapToLong(SplitUpdateRequest::getAmountMinor)
                .sum();

        List<String> errors = new ArrayList<>();
        if (totalAllocated != expense.getAmountMinor()) {
            errors.add("Split amounts (" + totalAllocated + ") must equal expense amount (" + expense.getAmountMinor() + ")");
        }

        // Check for negative amounts
        for (SplitUpdateRequest s : splits) {
            if (s.getAmountMinor() < 0) {
                errors.add("Split amounts cannot be negative");
                break;
            }
        }

        return new SplitValidationResponse(errors.isEmpty(), totalAllocated,
                expense.getAmountMinor(), totalAllocated - expense.getAmountMinor(), errors);
    }

    public List<ExpenseCategory> getCategories() {
        return categoryRepository.findAll();
    }

    @Transactional
    public ExpenseCategory createCategory(UUID tripId, UUID userId, String name, String icon, String color) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        String trimmed = name == null ? "" : name.trim();
        if (trimmed.isEmpty()) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.INVALID_INPUT, "Category name is required");
        }
        return categoryRepository.findByName(trimmed)
                .orElseGet(() -> categoryRepository.save(ExpenseCategory.builder()
                        .name(trimmed)
                        .icon(icon != null && !icon.isBlank() ? icon.trim() : "tag")
                        .color(color != null && !color.isBlank() ? color.trim() : "#6366F1")
                        .isSystem(false)
                        .sortOrder(100)
                        .build()));
    }

    public PageResponse<ExpenseResponse> searchExpenses(UUID tripId, UUID userId, String query,
                                                        UUID categoryId, UUID paidById,
                                                        Long minAmountMinor, Long maxAmountMinor,
                                                        OffsetDateTime start, OffsetDateTime end,
                                                        Pageable pageable) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        Page<Expense> page = expenseRepository.searchByTripId(tripId,
                (query != null && !query.isBlank()) ? query : null,
                categoryId, paidById, minAmountMinor, maxAmountMinor, start, end, pageable);
        return PageResponse.of(page.map(this::toResponse));
    }

    public PageResponse<AuditView> getExpenseAudit(UUID tripId, UUID expenseId, UUID userId, Pageable pageable) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        expenseRepository.findByIdAndTripIdAndDeletedAtIsNull(expenseId, tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.EXPENSE_NOT_FOUND));
        return PageResponse.of(auditLogRepository.findByExpenseId(expenseId, pageable).map(log ->
                new AuditView(log.getId(), expenseId,
                        log.getChangedBy() != null ? log.getChangedBy().getId() : null,
                        log.getChangedBy() != null ? log.getChangedBy().getFullName() : null,
                        log.getFieldName(), log.getOldValue(), log.getNewValue(), log.getChangedAt())));
    }

    public List<DuplicateGroup> findDuplicates(UUID tripId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        List<Expense> expenses = new ArrayList<>(expenseRepository.findConfirmedByTripId(tripId));
        expenses.sort(Comparator.comparing(Expense::getExpenseDate, Comparator.nullsLast(Comparator.naturalOrder())));

        Map<String, List<Expense>> groups = new LinkedHashMap<>();
        for (int i = 0; i < expenses.size(); i++) {
            Expense a = expenses.get(i);
            if (a.getAmountMinor() == null || a.getPaidBy() == null) continue;
            for (int j = i + 1; j < expenses.size(); j++) {
                Expense b = expenses.get(j);
                if (!Objects.equals(a.getAmountMinor(), b.getAmountMinor())) continue;
                if (!a.getPaidBy().getId().equals(b.getPaidBy() != null ? b.getPaidBy().getId() : null)) continue;
                if (!Objects.equals(a.getCurrency(), b.getCurrency())) continue;
                if (a.getExpenseDate() != null && b.getExpenseDate() != null
                        && Math.abs(java.time.Duration.between(a.getExpenseDate(), b.getExpenseDate()).toHours()) > 48) continue;
                String key = a.getAmountMinor() + "|" + a.getCurrency() + "|" + a.getPaidBy().getId();
                List<Expense> group = groups.computeIfAbsent(key, k -> new ArrayList<>());
                if (!group.contains(a)) group.add(a);
                if (!group.contains(b)) group.add(b);
            }
        }
        List<DuplicateGroup> result = new ArrayList<>();
        for (List<Expense> group : groups.values()) {
            if (group.size() < 2) continue;
            Expense first = group.get(0);
            result.add(new DuplicateGroup(first.getAmountMinor(), first.getCurrency(),
                    first.getPaidBy().getId(), first.getPaidBy().getFullName(),
                    group.stream().map(Expense::getId).toList(),
                    group.stream().map(Expense::getTitle).toList()));
        }
        return result;
    }

    @Transactional
    public ExpenseResponse uploadReceipt(UUID tripId, UUID expenseId, UUID userId,
                                         org.springframework.web.multipart.MultipartFile file) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        Expense expense = expenseRepository.findByIdAndTripIdAndDeletedAtIsNull(expenseId, tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.EXPENSE_NOT_FOUND));
        String url = mediaService.uploadFile(tripId, userId, file, "receipts");
        auditLog(expense, userId, "receiptUrl", expense.getReceiptUrl(), url);
        expense.setReceiptUrl(url);
        return toResponse(expenseRepository.save(expense));
    }

    public OcrResult ocrReceipt(UUID tripId, UUID userId, org.springframework.web.multipart.MultipartFile file) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        if (file == null || file.isEmpty()) {
            return new OcrResult(null, null, null, null, null, null);
        }
        String contentType = file.getContentType() != null ? file.getContentType() : "image/jpeg";
        if (!contentType.startsWith("image/")) {
            // Non-image file: return empty result derived from filename
            return ocrFallback(file.getOriginalFilename());
        }
        String dataUrl;
        try {
            dataUrl = "data:" + contentType + ";base64," + Base64.getEncoder().encodeToString(file.getBytes());
        } catch (java.io.IOException e) {
            log.warn("Failed to read receipt file for OCR, returning empty result: {}", e.getMessage());
            return ocrFallback(file.getOriginalFilename());
        }
        try {
            String instruction = "Extract expense data from this receipt image. Output ONLY valid JSON with fields: "
                    + "title (merchant or short description), amountMinor (total amount as integer minor units, e.g. paise/cents — convert decimals: 123.45 rupees = 12345), "
                    + "currency (ISO code like INR, default INR), date (YYYY-MM-DD or null), categoryName (one of: Food, Transport, Accommodation, Activities, Shopping, Utilities, Other), merchant (or null).";
            var provider = aiProviderFactory.getDefaultProvider();
            var response = provider.chatCompletion(new com.tripsync.ai.provider.ChatCompletionRequest(
                    List.of(
                            new com.tripsync.ai.provider.ChatMessage("system", "You extract structured data from receipt images. Output ONLY valid JSON.", null, null, null),
                            new com.tripsync.ai.provider.ChatMessage("user", null, null,
                                    List.of(new com.tripsync.ai.provider.ContentPart("text", instruction, null),
                                            new com.tripsync.ai.provider.ContentPart("image_url", null, new com.tripsync.ai.provider.ImageUrl(dataUrl, null))),
                                    null)),
                    null, 0.1, 500, 1.0, null, null));
            String content = response.choices().get(0).message().content();
            String s = content.trim().replaceFirst("^```json", "").replaceFirst("^```", "").replaceFirst("```$", "").trim();
            var node = objectMapper.readTree(s);
            Long amount = node.hasNonNull("amountMinor") ? node.get("amountMinor").asLong() : null;
            return new OcrResult(
                    node.hasNonNull("title") ? node.get("title").asText() : "Receipt expense",
                    amount,
                    node.hasNonNull("currency") ? node.get("currency").asText() : "INR",
                    node.hasNonNull("date") ? node.get("date").asText() : null,
                    node.hasNonNull("categoryName") ? node.get("categoryName").asText() : "Other",
                    node.hasNonNull("merchant") ? node.get("merchant").asText() : null);
        } catch (Exception e) {
            log.warn("AI OCR unavailable, returning empty result: {}", e.getMessage());
            return ocrFallback(file.getOriginalFilename());
        }
    }

    /** Returns a minimal OcrResult derived from a filename when AI is unavailable. */
    private OcrResult ocrFallback(String filename) {
        String title = null;
        if (filename != null && !filename.isBlank()) {
            // Strip extension and clean up underscores/hyphens to produce a human-readable title
            int dot = filename.lastIndexOf('.');
            String base = dot > 0 ? filename.substring(0, dot) : filename;
            title = base.replaceAll("[_\\-]+", " ").trim();
            if (title.isBlank()) title = null;
        }
        return new OcrResult(title, null, null, null, null, null);
    }

    private void checkTripAccess(Trip trip, UUID userId) {
        if (!trip.getCreator().getId().equals(userId) &&
            !participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(trip.getId(), userId)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED);
        }
    }

    private void auditLog(Expense expense, UUID changedById, String fieldName, String oldValue, String newValue) {
        User changedBy = User.builder().id(changedById).build();
        ExpenseAuditLog log = new ExpenseAuditLog();
        log.setExpense(expense);
        log.setChangedBy(changedBy);
        log.setFieldName(fieldName);
        log.setOldValue(oldValue);
        log.setNewValue(newValue);
        auditLogRepository.save(log);
    }

    private List<ExpenseSplit> toExpenseSplits(List<CustomSplitRequest> requests) {
        if (requests == null) {
            return null;
        }
        List<ExpenseSplit> splits = new ArrayList<>();
        for (CustomSplitRequest request : requests) {
            ExpenseSplit split = new ExpenseSplit();
            split.setBeneficiaryType(request.getBeneficiaryType());
            split.setBeneficiaryId(request.getBeneficiaryId());
            split.setAmountMinor(request.getAmountMinor());
            split.setWeight(request.getWeight());
            split.setPercentage(request.getPercentage());
            split.setExcluded(Boolean.TRUE.equals(request.getIsExcluded()));
            splits.add(split);
        }
        return splits;
    }

    private ExpenseResponse toResponse(Expense expense) {
        return new ExpenseResponse(expense.getId(), expense.getTrip().getId(), expense.getTitle(),
                expense.getAmountMinor(), expense.getCurrency(), expense.getCategory().getId(),
                expense.getCategory().getName(), expense.getCategory().getIcon(), expense.getCategory().getColor(),
                expense.getDescription(), expense.getExpenseDate(), expense.getPaidBy().getId(),
                expense.getPaidBy().getFullName(), expense.getCreatedBy().getId(), expense.getSplitMethod(),
                expense.getReceiptUrl(), expense.getStatus(), expense.getCreatedAt(), expense.getUpdatedAt(),
                expense.getSplits().stream().map(this::toSplitResponse).toList());
    }

    private ExpenseSplitResponse toSplitResponse(ExpenseSplit split) {
        return new ExpenseSplitResponse(split.getId(), split.getBeneficiaryType(), split.getBeneficiaryId(),
                split.getAmountMinor(), split.getWeight(), split.getPercentage(), split.isExcluded());
    }
}
