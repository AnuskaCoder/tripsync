package com.tripsync.settlement;

import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.common.PageResponse;
import com.tripsync.common.audit.SettlementAuditLog;
import com.tripsync.common.audit.SettlementAuditLogRepository;
import com.tripsync.expense.Expense;
import com.tripsync.expense.ExpenseRepository;
import com.tripsync.family.Family;
import com.tripsync.family.FamilyRepository;
import com.tripsync.notification.NotificationService;
import com.tripsync.notification.NotificationType;
import com.tripsync.trip.Trip;
import com.tripsync.trip.TripParticipant;
import com.tripsync.trip.TripParticipantRepository;
import com.tripsync.trip.TripRepository;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class SettlementService {

    private final SettlementRepository settlementRepository;
    private final PaymentRepository paymentRepository;
    private final TripRepository tripRepository;
    private final TripParticipantRepository participantRepository;
    private final FamilyRepository familyRepository;
    private final UserRepository userRepository;
    private final ExpenseRepository expenseRepository;
    private final SettlementEngine settlementEngine;
    private final SettlementAuditLogRepository auditLogRepository;
    private final NotificationService notificationService;

    public SettlementEngine.SettlementResult getBalances(UUID tripId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        List<Expense> expenses = expenseRepository.findByTripId(tripId, Pageable.unpaged()).getContent();
        List<TripParticipant> participants = participantRepository.findActiveByTripId(tripId);
        List<Family> families = familyRepository.findByTripId(tripId);
        List<Settlement> settlements = settlementRepository.findByTripId(tripId);
        List<Payment> payments = paymentRepository.findByTripId(tripId);

        return settlementEngine.calculateBalances(expenses, participants, families, settlements, payments);
    }

    public PageResponse<SettlementResponse> getSettlements(UUID tripId, UUID userId, Pageable pageable) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Page<Settlement> settlements = toPage(settlementRepository.findByTripId(tripId), pageable);
        return PageResponse.of(settlements.map(this::toSettlementResponse));
    }

    public PageResponse<PaymentResponse> getPayments(UUID tripId, UUID userId, Pageable pageable) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Page<Payment> payments = toPage(paymentRepository.findByTripId(tripId), pageable);
        return PageResponse.of(payments.map(this::toPaymentResponse));
    }

    @Transactional
    public SettlementResponse createSettlement(UUID tripId, UUID userId, SettlementCreateRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        User fromUser = userRepository.findById(request.getFromUserId())
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));
        User toUser = userRepository.findById(request.getToUserId())
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));

        if (fromUser.getId().equals(toUser.getId())) {
            throw new TripSyncException(ErrorCode.INVALID_SETTLEMENT_AMOUNT, "Cannot settle with yourself");
        }

        // Verify both users are trip participants
        if (!participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(tripId, fromUser.getId()) ||
            !participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(tripId, toUser.getId())) {
            throw new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED, "Both users must be trip participants");
        }

        // Check for existing pending settlement
        if (settlementRepository.existsByTripIdAndFromUserIdAndToUserIdAndStatusInAndDeletedAtIsNull(
                tripId, fromUser.getId(), toUser.getId(),
                List.of(PaymentStatus.PENDING, PaymentStatus.CONFIRMED))) {
            throw new TripSyncException(ErrorCode.ALREADY_SETTLED, "Settlement already exists between these users");
        }

        Settlement settlement = Settlement.builder()
                .trip(trip)
                .fromUser(fromUser)
                .toUser(toUser)
                .amountMinor(request.getAmountMinor())
                .status(PaymentStatus.PENDING)
                .paymentMethod(request.getPaymentMethod())
                .referenceId(request.getReferenceId())
                .notes(request.getNotes())
                .build();

        settlement = settlementRepository.save(settlement);
        log.info("Settlement created: {} from {} to {}", settlement.getId(), fromUser.getId(), toUser.getId());
        return toSettlementResponse(settlement);
    }

    @Transactional
    public SettlementResponse confirmSettlement(UUID tripId, UUID settlementId, UUID userId, SettlementConfirmRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Settlement settlement = settlementRepository.findByIdAndTripIdAndDeletedAtIsNull(settlementId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.SETTLEMENT_NOT_FOUND));

        // Only receiver or trip organizer/creator can confirm
        TripParticipant currentUser = participantRepository.findByTripIdAndUserId(tripId, userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED));
        if (!settlement.getToUser().getId().equals(userId) &&
            currentUser.getRole() != com.tripsync.trip.ParticipantRole.CREATOR &&
            currentUser.getRole() != com.tripsync.trip.ParticipantRole.ORGANIZER) {
            throw new TripSyncException(ErrorCode.ACCESS_DENIED, "Only receiver or trip organizer can confirm settlement");
        }

        if (settlement.getStatus() == PaymentStatus.CONFIRMED) {
            throw new TripSyncException(ErrorCode.ALREADY_SETTLED, "Settlement already confirmed");
        }

        String oldStatus = settlement.getStatus().name();
        settlement.setStatus(PaymentStatus.CONFIRMED);
        settlement.setSettledAt(OffsetDateTime.now());
        settlement.setPaymentMethod(request.getPaymentMethod() != null ? request.getPaymentMethod() : settlement.getPaymentMethod());
        settlement.setReferenceId(request.getReferenceId() != null ? request.getReferenceId() : settlement.getReferenceId());
        settlement.setUpiTransactionId(request.getUpiTransactionId());

        settlement = settlementRepository.save(settlement);
        auditLog(settlement, userId, "SETTLEMENT", "status", oldStatus, settlement.getStatus().name());
        log.info("Settlement confirmed: {} by user {}", settlementId, userId);
        return toSettlementResponse(settlement);
    }

    @Transactional
    public void cancelSettlement(UUID tripId, UUID settlementId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Settlement settlement = settlementRepository.findByIdAndTripIdAndDeletedAtIsNull(settlementId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.SETTLEMENT_NOT_FOUND));

        // Only sender or trip organizer/creator can cancel
        TripParticipant currentUser = participantRepository.findByTripIdAndUserId(tripId, userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED));
        if (!settlement.getFromUser().getId().equals(userId) &&
            currentUser.getRole() != com.tripsync.trip.ParticipantRole.CREATOR &&
            currentUser.getRole() != com.tripsync.trip.ParticipantRole.ORGANIZER) {
            throw new TripSyncException(ErrorCode.ACCESS_DENIED, "Only sender or trip organizer can cancel settlement");
        }

        if (settlement.getStatus() == PaymentStatus.CONFIRMED) {
            throw new TripSyncException(ErrorCode.INVALID_SETTLEMENT_AMOUNT, "Cannot cancel confirmed settlement");
        }

        String oldStatus = settlement.getStatus().name();
        settlement.setStatus(PaymentStatus.CANCELLED);
        settlement.setDeletedAt(OffsetDateTime.now());
        settlementRepository.save(settlement);
        auditLog(settlement, userId, "SETTLEMENT", "status", oldStatus, settlement.getStatus().name());
        log.info("Settlement cancelled: {} by user {}", settlementId, userId);
    }

    @Transactional
    public PaymentResponse recordPayment(UUID tripId, UUID userId, PaymentCreateRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        User sender = userRepository.findById(request.getSenderId())
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));
        User receiver = userRepository.findById(request.getReceiverId())
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));

        if (sender.getId().equals(receiver.getId())) {
            throw new TripSyncException(ErrorCode.INVALID_SETTLEMENT_AMOUNT, "Cannot pay yourself");
        }

        // Check idempotency
        if (paymentRepository.findByIdempotencyKey(request.getIdempotencyKey()).isPresent()) {
            throw new TripSyncException(ErrorCode.IDEMPOTENCY_KEY_EXISTS);
        }

        // Verify both users are trip participants
        if (!participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(tripId, sender.getId()) ||
            !participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(tripId, receiver.getId())) {
            throw new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED, "Both users must be trip participants");
        }

        Payment payment = Payment.builder()
                .trip(trip)
                .sender(sender)
                .receiver(receiver)
                .amountMinor(request.getAmountMinor())
                .currency(request.getCurrency() != null ? request.getCurrency() : "INR")
                .method(request.getMethod())
                .referenceId(request.getReferenceId())
                .status(PaymentStatus.PENDING)
                .paymentDate(OffsetDateTime.now())
                .idempotencyKey(request.getIdempotencyKey())
                .build();

        payment = paymentRepository.save(payment);
        auditLog(payment, userId, "PAYMENT", "CREATED", null, payment.getStatus().name());
        log.info("Payment recorded: {} from {} to {}", payment.getId(), sender.getId(), receiver.getId());
        return toPaymentResponse(payment);
    }

    @Transactional
    public PaymentResponse verifyPayment(UUID tripId, UUID paymentId, UUID userId, PaymentVerifyRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Payment payment = paymentRepository.findByIdAndTripIdAndDeletedAtIsNull(paymentId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.PAYMENT_NOT_FOUND));

        // Only receiver or trip organizer/creator can verify
        TripParticipant currentUser = participantRepository.findByTripIdAndUserId(tripId, userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED));
        if (!payment.getReceiver().getId().equals(userId) &&
            currentUser.getRole() != com.tripsync.trip.ParticipantRole.CREATOR &&
            currentUser.getRole() != com.tripsync.trip.ParticipantRole.ORGANIZER) {
            throw new TripSyncException(ErrorCode.ACCESS_DENIED, "Only receiver or trip organizer can verify payment");
        }

        if (payment.getStatus() == PaymentStatus.CONFIRMED) {
            throw new TripSyncException(ErrorCode.ALREADY_SETTLED, "Payment already verified");
        }

        if (request.getApproved()) {
            String oldStatus = payment.getStatus().name();
            payment.setStatus(PaymentStatus.CONFIRMED);
            payment.setVerifiedAt(OffsetDateTime.now());
            payment.setVerifiedBy(currentUser.getUser());
            payment.setUpiTransactionId(request.getUpiTransactionId());
            payment.setUpiRefId(request.getUpiRefId());
            auditLog(payment, userId, "PAYMENT", "status", oldStatus, payment.getStatus().name());
        } else {
            String oldStatus = payment.getStatus().name();
            payment.setStatus(PaymentStatus.FAILED);
            payment.setFailureReason(request.getRejectionReason());
            auditLog(payment, userId, "PAYMENT", "status", oldStatus, payment.getStatus().name());
        }

        payment = paymentRepository.save(payment);
        log.info("Payment {}: {} by user {}", paymentId, request.getApproved() ? "verified" : "rejected", userId);
        return toPaymentResponse(payment);
    }

    public SettlementEngine.UpiIntent generateUpiIntent(UUID tripId, UUID userId, UpiIntentRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        User sender = userRepository.findById(request.getSenderId())
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));
        User receiver = userRepository.findById(request.getReceiverId())
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));

        if (receiver.getUpiId() == null || receiver.getUpiId().isBlank()) {
            throw new TripSyncException(ErrorCode.UPI_ID_INVALID, "Receiver does not have a UPI ID configured");
        }

        String note = request.getNote() != null ? request.getNote() : "TripSync settlement for " + trip.getTitle();

        return settlementEngine.generateUpiIntent(
                sender.getId(),
                receiver.getId(),
                request.getAmountMinor(),
                request.getCurrency() != null ? request.getCurrency() : "INR",
                receiver.getUpiId(),
                receiver.getFullName(),
                note
        );
    }

    private void checkTripAccess(Trip trip, UUID userId) {
        if (!trip.getCreator().getId().equals(userId) &&
            !participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(trip.getId(), userId)) {
            throw new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED);
        }
    }

    private SettlementResponse toSettlementResponse(Settlement settlement) {
        return SettlementResponse.builder()
                .id(settlement.getId())
                .tripId(settlement.getTrip().getId())
                .fromUserId(settlement.getFromUser().getId())
                .fromUserName(settlement.getFromUser().getFullName())
                .toUserId(settlement.getToUser().getId())
                .toUserName(settlement.getToUser().getFullName())
                .amountMinor(settlement.getAmountMinor())
                .status(settlement.getStatus())
                .paymentMethod(settlement.getPaymentMethod())
                .referenceId(settlement.getReferenceId())
                .upiTransactionId(settlement.getUpiTransactionId())
                .notes(settlement.getNotes())
                .settledAt(settlement.getSettledAt())
                .createdAt(settlement.getCreatedAt())
                .build();
    }

    private PaymentResponse toPaymentResponse(Payment payment) {
        return PaymentResponse.builder()
                .id(payment.getId())
                .tripId(payment.getTrip().getId())
                .senderId(payment.getSender().getId())
                .senderName(payment.getSender().getFullName())
                .receiverId(payment.getReceiver().getId())
                .receiverName(payment.getReceiver().getFullName())
                .amountMinor(payment.getAmountMinor())
                .currency(payment.getCurrency())
                .method(payment.getMethod())
                .referenceId(payment.getReferenceId())
                .status(payment.getStatus())
                .paymentDate(payment.getPaymentDate())
                .verifiedAt(payment.getVerifiedAt())
                .verifiedById(payment.getVerifiedBy() != null ? payment.getVerifiedBy().getId() : null)
                .upiTransactionId(payment.getUpiTransactionId())
                .upiRefId(payment.getUpiRefId())
                .failureReason(payment.getFailureReason())
                .createdAt(payment.getCreatedAt())
                .build();
    }

    private void auditLog(Object entity, UUID changedById, String entityType, String fieldName, String oldValue, String newValue) {
        User changedBy = User.builder().id(changedById).build();
        SettlementAuditLog log = SettlementAuditLog.builder()
                .settlement(entity instanceof Settlement ? (Settlement) entity : null)
                .payment(entity instanceof Payment ? (Payment) entity : null)
                .changedBy(changedBy)
                .entityType(entityType)
                .fieldName(fieldName)
                .oldValue(oldValue)
                .newValue(newValue)
                .build();
        auditLogRepository.save(log);
    }

    public List<SettlementAuditEntry> getSettlementHistory(UUID tripId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        return auditLogRepository.findByTripId(tripId).stream()
                .map(entry -> new SettlementAuditEntry(
                        entry.getId(),
                        entry.getSettlement() != null ? entry.getSettlement().getId() : null,
                        entry.getPayment() != null ? entry.getPayment().getId() : null,
                        entry.getEntityType(),
                        entry.getFieldName(),
                        entry.getOldValue(),
                        entry.getNewValue(),
                        entry.getChangedBy() != null ? entry.getChangedBy().getId() : null,
                        entry.getChangedBy() != null ? entry.getChangedBy().getFullName() : "System",
                        entry.getChangedAt()
                ))
                .toList();
    }

    @Transactional
    public int sendSettlementReminders(UUID tripId, UUID userId, UUID targetUserId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        SettlementEngine.SettlementResult balances = getBalances(tripId, userId);
        int sent = 0;
        for (SettlementEngine.SettlementSuggestion suggestion : balances.getSuggestions()) {
            UUID fromUserId = suggestion.getFrom() != null ? suggestion.getFrom().getUserId() : null;
            if (fromUserId == null || (targetUserId != null && !fromUserId.equals(targetUserId))) {
                continue;
            }
            User debtor = userRepository.findById(fromUserId).orElse(null);
            if (debtor == null) {
                continue;
            }
            String toName = (suggestion.getTo() != null && suggestion.getTo().getUser() != null)
                    ? suggestion.getTo().getUser().getFullName()
                    : "recipient";
            String formatted = String.format("%.2f %s", suggestion.getAmountMinor() / 100.0, trip.getCurrency());
            notificationService.notifyUser(
                    debtor,
                    trip,
                    NotificationType.SETTLEMENT_REMINDER,
                    "Settlement reminder: " + trip.getTitle(),
                    "You owe " + formatted + " to " + toName + ".",
                    tripId
            );
            sent++;
        }
        return sent;
    }

    public String exportSettlementReportCsv(UUID tripId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        SettlementEngine.SettlementResult balances = getBalances(tripId, userId);
        List<Settlement> settlements = settlementRepository.findByTripId(tripId);
        List<Payment> payments = paymentRepository.findByTripId(tripId);

        StringBuilder sb = new StringBuilder();
        sb.append("Section,Participant/From,To,Paid,Owed,NetBalance,Amount,Status,Date\n");
        for (SettlementEngine.ParticipantBalance b : balances.getBalances()) {
            String userName = b.getUser() != null ? b.getUser().getFullName() : "";
            sb.append("BALANCE,")
                    .append(csv(userName)).append(',')
                    .append(',')
                    .append(String.format("%.2f", b.getTotalPaidMinor() / 100.0)).append(',')
                    .append(String.format("%.2f", b.getTotalShareMinor() / 100.0)).append(',')
                    .append(String.format("%.2f", b.getBalanceMinor() / 100.0)).append(",,,\n");
        }
        for (Settlement s : settlements) {
            sb.append("SETTLEMENT,")
                    .append(csv(s.getFromUser() != null ? s.getFromUser().getFullName() : "")).append(',')
                    .append(csv(s.getToUser() != null ? s.getToUser().getFullName() : "")).append(",,,,")
                    .append(String.format("%.2f", s.getAmountMinor() / 100.0)).append(',')
                    .append(s.getStatus()).append(',')
                    .append(s.getSettledAt() != null ? s.getSettledAt() : s.getCreatedAt()).append('\n');
        }
        for (Payment p : payments) {
            sb.append("PAYMENT,")
                    .append(csv(p.getSender() != null ? p.getSender().getFullName() : "")).append(',')
                    .append(csv(p.getReceiver() != null ? p.getReceiver().getFullName() : "")).append(",,,,")
                    .append(String.format("%.2f", p.getAmountMinor() / 100.0)).append(',')
                    .append(p.getStatus()).append(',')
                    .append(p.getPaymentDate()).append('\n');
        }
        return sb.toString();
    }

    private String csv(String value) {
        if (value == null) return "";
        String escaped = value.replace("\"", "\"\"");
        return "\"" + escaped + "\"";
    }

    public record SettlementAuditEntry(
            UUID id,
            UUID settlementId,
            UUID paymentId,
            String entityType,
            String fieldName,
            String oldValue,
            String newValue,
            UUID changedById,
            String changedByName,
            OffsetDateTime changedAt
    ) {}

    private <T> Page<T> toPage(List<T> items, Pageable pageable) {
        int start = (int) Math.min(pageable.getOffset(), items.size());
        int end = Math.min(start + pageable.getPageSize(), items.size());
        return new PageImpl<>(items.subList(start, end), pageable, items.size());
    }
}