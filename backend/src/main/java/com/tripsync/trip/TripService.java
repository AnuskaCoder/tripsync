package com.tripsync.trip;

import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.common.PageResponse;
import com.tripsync.common.TripStatus;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class TripService {

    private final TripRepository tripRepository;
    private final UserRepository userRepository;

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
}