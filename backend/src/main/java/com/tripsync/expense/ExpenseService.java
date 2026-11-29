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

        return SplitValidationResponse.builder()
                .valid(errors.isEmpty())
                .totalAllocatedMinor(totalAllocated)
                .expenseAmountMinor(expense.getAmountMinor())
                .differenceMinor(totalAllocated - expense.getAmountMinor())
                .errors(errors)
                .build();
    }

    public List<ExpenseCategory> getCategories() {
        return categoryRepository.findAll();
    }

    private void checkTripAccess(Trip trip, UUID userId) {
        if (!trip.getCreator().getId().equals(userId) &&
            !participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(trip.getId(), userId)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED);
        }
    }

    private void auditLog(Expense expense, UUID changedById, String fieldName, String oldValue, String newValue) {
        User changedBy = User.builder().id(changedById).build();
        ExpenseAuditLog log = ExpenseAuditLog.builder()
                .expense(expense)
                .changedBy(changedBy)
                .fieldName(fieldName)
                .oldValue(oldValue)
                .newValue(newValue)
                .build();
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
        return ExpenseResponse.builder()
                .id(expense.getId())
                .tripId(expense.getTrip().getId())
                .title(expense.getTitle())
                .amountMinor(expense.getAmountMinor())
                .currency(expense.getCurrency())
                .categoryId(expense.getCategory().getId())
                .categoryName(expense.getCategory().getName())
                .categoryIcon(expense.getCategory().getIcon())
                .categoryColor(expense.getCategory().getColor())
                .description(expense.getDescription())
                .expenseDate(expense.getExpenseDate())
                .paidById(expense.getPaidBy().getId())
                .paidByName(expense.getPaidBy().getFullName())
                .createdById(expense.getCreatedBy().getId())
                .splitMethod(expense.getSplitMethod())
                .receiptUrl(expense.getReceiptUrl())
                .status(expense.getStatus())
                .createdAt(expense.getCreatedAt())
                .updatedAt(expense.getUpdatedAt())
                .splits(expense.getSplits().stream().map(this::toSplitResponse).toList())
                .build();
    }

    private ExpenseSplitResponse toSplitResponse(ExpenseSplit split) {
        return ExpenseSplitResponse.builder()
                .id(split.getId())
                .beneficiaryType(split.getBeneficiaryType())
                .beneficiaryId(split.getBeneficiaryId())
                .amountMinor(split.getAmountMinor())
                .weight(split.getWeight())
                .percentage(split.getPercentage())
                .isExcluded(split.isExcluded())
                .build();
    }
}
