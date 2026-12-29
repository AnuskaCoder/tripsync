package com.tripsync.trip;

import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.common.PageResponse;
import com.tripsync.common.TripStatus;
import com.tripsync.expense.Expense;
import com.tripsync.expense.ExpenseRepository;
import com.tripsync.family.Family;
import com.tripsync.family.FamilyMemberRepository;
import com.tripsync.family.FamilyRepository;
import com.tripsync.settlement.Payment;
import com.tripsync.settlement.PaymentRepository;
import com.tripsync.settlement.Settlement;
import com.tripsync.settlement.SettlementRepository;
import com.tripsync.trip.TripParticipant;
import com.tripsync.trip.TripParticipantRepository;
import com.tripsync.trip.TripItinerary;
import com.tripsync.trip.TripItineraryRepository;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TripService {

    private final TripRepository tripRepository;
    private final UserRepository userRepository;
    private final TripParticipantRepository participantRepository;
    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final ExpenseRepository expenseRepository;
    private final SettlementRepository settlementRepository;
    private final PaymentRepository paymentRepository;
    private final TripItineraryRepository itineraryRepository;
    private final TripAnnouncementRepository announcementRepository;
    private final com.tripsync.notification.NotificationService notificationService;

    @Transactional
    public TripResponse createTrip(UUID creatorId, TripCreateRequest request) {
        validateDates(request.getStartDate(), request.getEndDate());

        User creator = userRepository.findById(creatorId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.USER_NOT_FOUND));

        Trip trip = Trip.builder()
                .creator(creator)
                .title(request.getTitle())
                .description(request.getDescription())
                .destination(request.getDestination())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .currency(request.getCurrency())
                .estimatedBudgetMinor(request.getEstimatedBudgetMinor())
                .timezone(request.getTimezone())
                .build();

        trip = tripRepository.save(trip);
        if (participantRepository.findByTripIdAndUserId(trip.getId(), creatorId).isEmpty()) {
            participantRepository.save(TripParticipant.builder()
                    .trip(trip)
                    .user(creator)
                    .role(ParticipantRole.CREATOR)
                    .isActive(true)
                    .build());
        }
        log.info("Trip created: {} by user: {}", trip.getId(), creatorId);
        return TripResponse.from(trip);
    }

    public TripResponse getTrip(UUID tripId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));

        checkTripAccess(trip, userId);
        return TripResponse.from(trip);
    }

    public PageResponse<TripResponse> getMyTrips(UUID userId, Pageable pageable) {
        Page<Trip> trips = tripRepository.findAllForUser(userId, pageable);
        return PageResponse.of(trips.map(TripResponse::from));
    }

    public PageResponse<TripResponse> getCreatedTrips(UUID userId, Pageable pageable) {
        Page<Trip> trips = tripRepository.findByCreatorId(userId, pageable);
        return PageResponse.of(trips.map(TripResponse::from));
    }

    @Transactional
    public TripResponse updateTrip(UUID tripId, UUID userId, TripUpdateRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));

        checkTripOrganizerAccess(trip, userId);

        if (request.getTitle() != null) trip.setTitle(request.getTitle());
        if (request.getDescription() != null) trip.setDescription(request.getDescription());
        if (request.getDestination() != null) trip.setDestination(request.getDestination());
        if (request.getStartDate() != null) trip.setStartDate(request.getStartDate());
        if (request.getEndDate() != null) trip.setEndDate(request.getEndDate());
        if (request.getCurrency() != null) trip.setCurrency(request.getCurrency());
        if (request.getEstimatedBudgetMinor() != null) trip.setEstimatedBudgetMinor(request.getEstimatedBudgetMinor());
        if (request.getStatus() != null) trip.setStatus(request.getStatus());
        if (request.getCoverImageUrl() != null) trip.setCoverImageUrl(request.getCoverImageUrl());
        if (request.getTimezone() != null) trip.setTimezone(request.getTimezone());

        validateDates(trip.getStartDate(), trip.getEndDate());

        trip = tripRepository.save(trip);
        log.info("Trip updated: {} by user: {}", tripId, userId);
        return TripResponse.from(trip);
    }

    @Transactional
    public void deleteTrip(UUID tripId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));

        checkTripCreatorAccess(trip, userId);

        trip.setStatus(com.tripsync.common.TripStatus.ARCHIVED);
        trip.setArchivedAt(java.time.OffsetDateTime.now());
        tripRepository.save(trip);
        log.info("Trip archived: {} by user: {}", tripId, userId);
    }

    @Transactional
    public TripResponse updateTripStatus(UUID tripId, UUID userId, TripStatus status) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));

        checkTripOrganizerAccess(trip, userId);

        trip.setStatus(status);
        trip = tripRepository.save(trip);
        return TripResponse.from(trip);
    }

    public record AnnouncementRequest(String title, String message) {}

    public record AnnouncementView(UUID id, UUID tripId, UUID authorId, String authorName,
                                   String title, String message, OffsetDateTime createdAt) {}

    public record ShareRequest(Boolean enabled) {}

    public record ShareView(boolean enabled, String shareToken) {}

    public record PublicTripView(UUID id, String title, String destination, LocalDate startDate,
                                 LocalDate endDate, String currency, String status,
                                 long participantCount) {}

    private AnnouncementView toAnnouncementView(TripAnnouncement a) {
        return new AnnouncementView(a.getId(), a.getTrip() != null ? a.getTrip().getId() : null,
                a.getAuthor() != null ? a.getAuthor().getId() : null,
                a.getAuthor() != null ? a.getAuthor().getFullName() : null,
                a.getTitle(), a.getMessage(), a.getCreatedAt());
    }

    @Transactional
    public TripResponse duplicateTrip(UUID tripId, UUID userId) {
        Trip source = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(source, userId);

        User currentUser = userRepository.findById(userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));

        Trip copy = Trip.builder()
                .creator(currentUser)
                .title(source.getTitle() + " (copy)")
                .description(source.getDescription())
                .destination(source.getDestination())
                .startDate(source.getStartDate())
                .endDate(source.getEndDate())
                .currency(source.getCurrency())
                .estimatedBudgetMinor(source.getEstimatedBudgetMinor())
                .status(TripStatus.DRAFT)
                .coverImageUrl(source.getCoverImageUrl())
                .timezone(source.getTimezone())
                .build();
        copy = tripRepository.save(copy);

        participantRepository.save(TripParticipant.builder()
                .trip(copy).user(currentUser).role(ParticipantRole.CREATOR).isActive(true).build());

        for (TripParticipant p : participantRepository.findActiveByTripId(tripId)) {
            if (p.getUser().getId().equals(userId) || p.getUser().getId().equals(source.getCreator().getId())) continue;
            participantRepository.save(TripParticipant.builder()
                    .trip(copy).user(p.getUser()).role(p.getRole()).isActive(true).build());
        }
        // Preserve original creator as organizer when duplicator is someone else
        if (!source.getCreator().getId().equals(userId)) {
            participantRepository.save(TripParticipant.builder()
                    .trip(copy).user(source.getCreator()).role(ParticipantRole.ORGANIZER).isActive(true).build());
        }

        for (Family family : familyRepository.findByTripId(tripId)) {
            Family newFamily = Family.builder()
                    .trip(copy).name(family.getName()).representative(family.getRepresentative()).build();
            newFamily = familyRepository.save(newFamily);
            for (com.tripsync.family.FamilyMember member : familyMemberRepository.findByFamilyId(family.getId())) {
                familyMemberRepository.save(com.tripsync.family.FamilyMember.builder()
                        .family(newFamily).user(member.getUser()).relation(member.getRelation())
                        .isAdult(member.isAdult()).expenseWeight(member.getExpenseWeight()).build());
            }
        }

        log.info("Trip duplicated: {} -> {} by user {}", tripId, copy.getId(), userId);
        return TripResponse.from(copy);
    }

    @Transactional
    public TripResponse cancelTrip(UUID tripId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripOrganizerAccess(trip, userId);
        trip.setStatus(TripStatus.CANCELLED);
        trip = tripRepository.save(trip);
        notificationService.notifyTripMembers(trip, userId,
                com.tripsync.notification.NotificationType.TRIP_ANNOUNCEMENT,
                "Trip cancelled", "The trip \"" + trip.getTitle() + "\" has been cancelled.", tripId);
        log.info("Trip cancelled: {} by user {}", tripId, userId);
        return TripResponse.from(trip);
    }

    public PageResponse<AnnouncementView> getAnnouncements(UUID tripId, UUID userId, Pageable pageable) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        return PageResponse.of(announcementRepository
                .findByTripIdOrderByCreatedAtDesc(tripId, pageable).map(this::toAnnouncementView));
    }

    @Transactional
    public AnnouncementView createAnnouncement(UUID tripId, UUID userId, AnnouncementRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripOrganizerAccess(trip, userId);
        if (request.title() == null || request.title().isBlank() || request.message() == null || request.message().isBlank()) {
            throw new TripSyncException(ErrorCode.INVALID_INPUT, "Announcement title and message are required");
        }
        User author = userRepository.findById(userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));
        TripAnnouncement a = announcementRepository.save(TripAnnouncement.builder()
                .trip(trip).author(author).title(request.title()).message(request.message()).build());
        notificationService.notifyTripMembers(trip, userId,
                com.tripsync.notification.NotificationType.TRIP_ANNOUNCEMENT,
                request.title(), request.message(), a.getId());
        return toAnnouncementView(a);
    }

    @Transactional
    public ShareView updateShare(UUID tripId, UUID userId, ShareRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripOrganizerAccess(trip, userId);
        boolean enabled = request.enabled() != null && request.enabled();
        trip.setShareEnabled(enabled);
        if (enabled && (trip.getShareToken() == null || trip.getShareToken().isBlank())) {
            trip.setShareToken(UUID.randomUUID().toString());
        }
        tripRepository.save(trip);
        return new ShareView(trip.isShareEnabled(), trip.getShareToken());
    }

    public PublicTripView getPublicTrip(String token) {
        Trip trip = tripRepository.findByShareTokenAndShareEnabledTrue(token)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Public trip link not found or disabled"));
        long participants = participantRepository.findActiveByTripId(trip.getId()).size();
        return new PublicTripView(trip.getId(), trip.getTitle(), trip.getDestination(),
                trip.getStartDate(), trip.getEndDate(), trip.getCurrency(),
                trip.getStatus() != null ? trip.getStatus().name() : null, participants);
    }

    private void validateDates(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null && endDate.isBefore(startDate)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.INVALID_TRIP_DATES, "End date must be after start date");
        }
    }

    private void checkTripAccess(Trip trip, UUID userId) {
        boolean isCreator = trip.getCreator().getId().equals(userId);
        boolean isParticipant = trip.getParticipants().stream()
                .anyMatch(p -> p.getUser().getId().equals(userId) && p.isActive());
        
        if (!isCreator && !isParticipant) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED);
        }
    }

    private void checkTripOrganizerAccess(Trip trip, UUID userId) {
        boolean isCreator = trip.getCreator().getId().equals(userId);
        boolean isOrganizer = trip.getParticipants().stream()
                .anyMatch(p -> p.getUser().getId().equals(userId) 
                        && p.isActive() 
                        && (p.getRole() == com.tripsync.trip.ParticipantRole.ORGANIZER 
                        || p.getRole() == com.tripsync.trip.ParticipantRole.CREATOR));
        
        if (!isCreator && !isOrganizer) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ORGANIZER_REQUIRED);
        }
    }

    private void checkTripCreatorAccess(Trip trip, UUID userId) {
        if (!trip.getCreator().getId().equals(userId)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_CREATOR_ONLY);
        }
    }

    public TripDashboardSummary getTripDashboard(UUID tripId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));

        checkTripAccess(trip, userId);

        // Get expenses
        List<Expense> expenses = expenseRepository.findConfirmedByTripId(tripId);
        Long totalExpensesMinor = expenses.stream()
                .mapToLong(Expense::getAmountMinor)
                .sum();
        Integer expenseCount = expenses.size();

        // Get participants
        List<TripParticipant> participants = participantRepository.findActiveByTripId(tripId);
        Integer participantCount = participants.size();

        // Get families
        List<Family> families = familyRepository.findByTripId(tripId);
        Integer familyCount = families.size();

        // Build participant -> family map
        Map<UUID, Family> participantFamilyMap = new java.util.HashMap<>();
        for (Family family : families) {
            familyMemberRepository.findByFamilyId(family.getId()).forEach(member -> {
                participantFamilyMap.put(member.getUser().getId(), family);
            });
        }

        // Get upcoming activities (next 7 days)
        OffsetDateTime now = OffsetDateTime.now();
        OffsetDateTime weekLater = now.plusDays(7);
        TripItinerary activeItinerary = itineraryRepository.findActiveByTripId(tripId).orElse(null);
        List<ItineraryActivity> upcomingActivities = new ArrayList<>();
        if (activeItinerary != null) {
            for (ItineraryDay day : activeItinerary.getDays()) {
                for (ItineraryActivity activity : day.getActivities()) {
                    if (activity.getStartTime() != null) {
                        OffsetDateTime activityStart = OffsetDateTime.of(
                                day.getDate(), activity.getStartTime(), now.getOffset());
                        if (activityStart.isAfter(now) && activityStart.isBefore(weekLater)) {
                            upcomingActivities.add(activity);
                        }
                    }
                }
            }
            upcomingActivities.sort((a, b) -> {
                // Need to find the day for each activity to compare dates
                // For simplicity, just use startTime comparison
                return a.getStartTime().compareTo(b.getStartTime());
            });
            if (upcomingActivities.size() > 10) {
                upcomingActivities = upcomingActivities.subList(0, 10);
            }
        }

        // Calculate budget used percentage
        Integer budgetUsedPercentage = 0;
        if (trip.getEstimatedBudgetMinor() != null && trip.getEstimatedBudgetMinor() > 0) {
            budgetUsedPercentage = Math.min(
                    (int) ((totalExpensesMinor * 100) / trip.getEstimatedBudgetMinor()),
                    100);
        }

        // Calculate participant balances
        List<TripDashboardSummary.ParticipantBalance> balances = participants.stream()
                .map(p -> {
                    Long paid = expenses.stream()
                            .filter(e -> e.getPaidBy().getId().equals(p.getUser().getId()))
                            .mapToLong(Expense::getAmountMinor)
                            .sum();
                    Long share = expenses.stream()
                            .flatMap(e -> e.getSplits().stream())
                            .filter(s -> s.getBeneficiaryId().equals(p.getUser().getId()) 
                                    && s.getBeneficiaryType() == com.tripsync.expense.BeneficiaryType.USER)
                            .mapToLong(s -> s.getAmountMinor())
                            .sum();
                    Family family = participantFamilyMap.get(p.getUser().getId());
                    return TripDashboardSummary.ParticipantBalance.builder()
                            .userId(p.getUser().getId())
                            .user(p.getUser())
                            .totalPaidMinor(paid)
                            .totalShareMinor(share)
                            .balanceMinor(paid - share)
                            .isFamily(family != null)
                            .familyId(family != null ? family.getId() : null)
                            .familyName(family != null ? family.getName() : null)
                            .build();
                })
                .collect(Collectors.toList());

        // Build trip summary
        TripDashboardSummary.TripSummary tripSummary = TripDashboardSummary.TripSummary.builder()
                .id(trip.getId())
                .creatorId(trip.getCreator().getId())
                .title(trip.getTitle())
                .destination(trip.getDestination())
                .startDate(trip.getStartDate())
                .endDate(trip.getEndDate())
                .currency(trip.getCurrency())
                .estimatedBudgetMinor(trip.getEstimatedBudgetMinor())
                .status(trip.getStatus())
                .coverImageUrl(trip.getCoverImageUrl())
                .participantCount(participantCount)
                .expenseCount(expenseCount)
                .totalExpensesMinor(totalExpensesMinor)
                .build();

        return TripDashboardSummary.builder()
                .trip(tripSummary)
                .totalExpensesMinor(totalExpensesMinor)
                .estimatedBudgetMinor(trip.getEstimatedBudgetMinor())
                .budgetUsedPercentage(budgetUsedPercentage)
                .participantCount(participantCount)
                .familyCount(familyCount)
                .upcomingActivities(upcomingActivities)
                .expenseCount((long) expenseCount)
                .balances(balances)
                .build();
    }
}