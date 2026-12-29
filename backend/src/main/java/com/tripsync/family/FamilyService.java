package com.tripsync.family;

import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.trip.Trip;
import com.tripsync.trip.TripRepository;
import com.tripsync.trip.TripParticipant;
import com.tripsync.trip.TripParticipantRepository;
import com.tripsync.trip.ParticipantRole;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FamilyService {

    private static final Logger log = LoggerFactory.getLogger(FamilyService.class);

    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final TripRepository tripRepository;
    private final TripParticipantRepository participantRepository;
    private final UserRepository userRepository;
    private final com.tripsync.expense.ExpenseRepository expenseRepository;

    public record MemberUpdateRequest(String relation, Boolean isAdult, java.math.BigDecimal expenseWeight) {}

    public record FamilySummaryView(UUID familyId, UUID tripId, String name, UUID representativeId,
                                    long memberCount, java.math.BigDecimal totalExpenseWeight,
                                    long totalPaidMinor, long totalShareMinor, long balanceMinor) {}

    @Transactional
    public FamilyResponse createFamily(UUID tripId, UUID userId, FamilyCreateRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));

        // Check if user is trip organizer or creator
        TripParticipant participant = participantRepository.findByTripIdAndUserId(tripId, userId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED));

        if (participant.getRole() != ParticipantRole.CREATOR && participant.getRole() != ParticipantRole.ORGANIZER) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ORGANIZER_REQUIRED);
        }

        // Check if family name already exists in trip
        if (familyRepository.findByTripIdAndName(tripId, request.getName()).isPresent()) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.MEMBER_ALREADY_EXISTS, "Family with this name already exists");
        }

        // Get representative user
        UUID repId = request.getRepresentativeId() != null ? request.getRepresentativeId() : userId;
        User representative = userRepository.findById(repId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.USER_NOT_FOUND));

        // Verify representative is a participant
        if (!participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(tripId, repId)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_REP_REQUIRED, "Representative must be a trip participant");
        }

        Family family = new Family();
        family.setTrip(trip);
        family.setName(request.getName());
        family.setRepresentative(representative);

        family = familyRepository.save(family);

        // Add representative as first member
        FamilyMember member = FamilyMember.builder()
                .family(family)
                .user(representative)
                .relation("Representative")
                .isAdult(true)
                .build();
        familyMemberRepository.save(member);

        log.info("Family created: {} in trip {}", family.getName(), tripId);
        return FamilyResponse.from(family, familyMemberRepository.findByFamilyId(family.getId()));
    }

    public List<FamilyResponse> getFamiliesByTrip(UUID tripId, UUID userId) {
        // Check access
        checkTripAccess(tripId, userId);

        List<Family> families = familyRepository.findByTripId(tripId);
        return families.stream().map(family -> FamilyResponse.from(family, familyMemberRepository.findByFamilyId(family.getId()))).toList();
    }

    public FamilyResponse getFamily(UUID familyId, UUID userId) {
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_NOT_FOUND));

        checkTripAccess(family.getTrip().getId(), userId);
        return FamilyResponse.from(family, familyMemberRepository.findByFamilyId(family.getId()));
    }

    @Transactional
    public FamilyResponse updateFamily(UUID familyId, UUID userId, FamilyUpdateRequest request) {
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_NOT_FOUND));

        checkTripOrganizerAccess(family.getTrip().getId(), userId);

        if (request.getName() != null) {
            family.setName(request.getName());
        }
        if (request.getRepresentativeId() != null) {
            User newRep = userRepository.findById(request.getRepresentativeId())
                    .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.USER_NOT_FOUND));

            // Verify new rep is a participant
            if (!participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(family.getTrip().getId(), newRep.getId())) {
                throw new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_REP_REQUIRED, "Representative must be a trip participant");
            }

            family.setRepresentative(newRep);
        }

        family = familyRepository.save(family);
        return FamilyResponse.from(family);
    }

    @Transactional
    public void deleteFamily(UUID familyId, UUID userId) {
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_NOT_FOUND));

        checkTripOrganizerAccess(family.getTrip().getId(), userId);

        familyRepository.delete(family);
        log.info("Family deleted: {}", familyId);
    }

    @Transactional
    public FamilyMemberResponse addMember(UUID familyId, UUID userId, FamilyMemberAddRequest request) {
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_NOT_FOUND));

        // Only family representative or trip organizer can add members
        TripParticipant participant = participantRepository.findByTripIdAndUserId(family.getTrip().getId(), userId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED));

        if (participant.getRole() != ParticipantRole.CREATOR && 
            participant.getRole() != ParticipantRole.ORGANIZER &&
            !family.getRepresentative().getId().equals(userId)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_REP_REQUIRED);
        }

        User newMember = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.USER_NOT_FOUND));

        // Check if user is trip participant
        if (!participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(family.getTrip().getId(), newMember.getId())) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED, "User must be a trip participant");
        }

        // Check if already member
        if (familyMemberRepository.existsByFamilyIdAndUserId(familyId, newMember.getId())) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.MEMBER_ALREADY_EXISTS);
        }

        FamilyMember member = FamilyMember.builder()
                .family(family)
                .user(newMember)
                .relation(request.getRelation())
                .isAdult(request.getIsAdult())
                .build();

        familyMemberRepository.save(member);
        return toMemberResponse(member);
    }

    @Transactional
    public void removeMember(UUID familyId, UUID memberUserId, UUID userId) {
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_NOT_FOUND));

        TripParticipant participant = participantRepository.findByTripIdAndUserId(family.getTrip().getId(), userId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED));

        if (participant.getRole() != ParticipantRole.CREATOR && 
            participant.getRole() != ParticipantRole.ORGANIZER &&
            !family.getRepresentative().getId().equals(userId)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_REP_REQUIRED);
        }

        // Cannot remove representative
        if (family.getRepresentative().getId().equals(memberUserId)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.CANNOT_REMOVE_REPRESENTATIVE);
        }

        FamilyMember member = familyMemberRepository.findByFamilyIdAndUserId(familyId, memberUserId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_NOT_FOUND));

        familyMemberRepository.delete(member);
    }

    @Transactional
    public FamilyMemberResponse updateMember(UUID familyId, UUID memberUserId, UUID userId, MemberUpdateRequest request) {
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_NOT_FOUND));

        TripParticipant participant = participantRepository.findByTripIdAndUserId(family.getTrip().getId(), userId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED));

        if (participant.getRole() != ParticipantRole.CREATOR &&
            participant.getRole() != ParticipantRole.ORGANIZER &&
            !family.getRepresentative().getId().equals(userId)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_REP_REQUIRED);
        }

        FamilyMember member = familyMemberRepository.findByFamilyIdAndUserId(familyId, memberUserId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_NOT_FOUND));

        if (request.relation() != null) member.setRelation(request.relation());
        if (request.isAdult() != null) member.setAdult(request.isAdult());
        if (request.expenseWeight() != null) {
            if (request.expenseWeight().signum() < 0) {
                throw new TripSyncException(com.tripsync.common.ErrorCode.INVALID_INPUT, "expenseWeight cannot be negative");
            }
            member.setExpenseWeight(request.expenseWeight());
        }
        return toMemberResponse(familyMemberRepository.save(member));
    }

    public FamilySummaryView getFamilySummary(UUID tripId, UUID familyId, UUID userId) {
        checkTripAccess(tripId, userId);
        Family family = familyRepository.findById(familyId)
                .filter(f -> f.getTrip().getId().equals(tripId))
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_NOT_FOUND));
        return summarize(family);
    }

    public List<FamilySummaryView> getFamilySummaries(UUID tripId, UUID userId) {
        checkTripAccess(tripId, userId);
        return familyRepository.findByTripId(tripId).stream().map(this::summarize).toList();
    }

    private FamilySummaryView summarize(Family family) {
        List<FamilyMember> members = familyMemberRepository.findByFamilyId(family.getId());
        java.util.Set<UUID> memberIds = new java.util.HashSet<>();
        java.math.BigDecimal weight = java.math.BigDecimal.ZERO;
        for (FamilyMember m : members) {
            memberIds.add(m.getUser().getId());
            if (m.getExpenseWeight() != null) weight = weight.add(m.getExpenseWeight());
        }
        List<com.tripsync.expense.Expense> expenses = expenseRepository.findConfirmedByTripId(family.getTrip().getId());
        long paid = expenses.stream()
                .filter(e -> e.getPaidBy() != null && memberIds.contains(e.getPaidBy().getId()))
                .mapToLong(e -> e.getAmountMinor() != null ? e.getAmountMinor() : 0L).sum();
        long share = expenses.stream()
                .flatMap(e -> e.getSplits() != null ? e.getSplits().stream() : java.util.stream.Stream.empty())
                .filter(s -> (s.getBeneficiaryType() == com.tripsync.expense.BeneficiaryType.USER && memberIds.contains(s.getBeneficiaryId()))
                        || (s.getBeneficiaryType() == com.tripsync.expense.BeneficiaryType.FAMILY && family.getId().equals(s.getBeneficiaryId())))
                .mapToLong(s -> s.getAmountMinor() != null ? s.getAmountMinor() : 0L).sum();
        return new FamilySummaryView(family.getId(), family.getTrip().getId(), family.getName(),
                family.getRepresentative().getId(), members.size(), weight, paid, share, paid - share);
    }

    private void checkTripAccess(UUID tripId, UUID userId) {
        if (!participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(tripId, userId)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED);
        }
    }

    private void checkTripOrganizerAccess(UUID tripId, UUID userId) {
        TripParticipant participant = participantRepository.findByTripIdAndUserId(tripId, userId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED));

        if (participant.getRole() != ParticipantRole.CREATOR && participant.getRole() != ParticipantRole.ORGANIZER) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ORGANIZER_REQUIRED);
        }
    }

    private FamilyMemberResponse toMemberResponse(FamilyMember member) {
        return FamilyMemberResponse.builder()
                .id(member.getId())
                .familyId(member.getFamily().getId())
                .userId(member.getUser().getId())
                .user(member.getUser())
                .relation(member.getRelation())
                .isAdult(member.getIsAdult())
                .expenseWeight(member.getExpenseWeight())
                .createdAt(member.getCreatedAt())
                .build();
    }
}
