package com.tripsync.trip;

import com.tripsync.common.TripSyncException;
import com.tripsync.common.PageResponse;
import com.tripsync.family.Family;
import com.tripsync.family.FamilyMemberRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class TripParticipantService {

    private final TripParticipantRepository participantRepository;
    private final TripRepository tripRepository;
    private final FamilyMemberRepository familyMemberRepository;

    public PageResponse<TripParticipantResponse> getParticipants(UUID tripId, UUID userId, Pageable pageable) {
        checkTripAccess(tripId, userId);

        java.util.List<TripParticipant> allParticipants = participantRepository.findActiveByTripId(tripId);
        int start = (int) Math.min(pageable.getOffset(), allParticipants.size());
        int end = Math.min(start + pageable.getPageSize(), allParticipants.size());
        Page<TripParticipant> participants = new PageImpl<>(
                allParticipants.subList(start, end), pageable, allParticipants.size());
        return PageResponse.of(participants.map(TripParticipantResponse::from));
    }

    @Transactional
    public TripParticipantResponse updateRole(UUID tripId, UUID userId, UUID participantUserId, ParticipantRole newRole) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));

        // Check if user is creator or organizer
        TripParticipant currentUser = participantRepository.findByTripIdAndUserId(tripId, userId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED));

        if (currentUser.getRole() != ParticipantRole.CREATOR && currentUser.getRole() != ParticipantRole.ORGANIZER) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ORGANIZER_REQUIRED);
        }

        // Cannot change creator role
        if (trip.getCreator().getId().equals(participantUserId)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.CANNOT_REMOVE_CREATOR);
        }

        TripParticipant participant = participantRepository.findByTripIdAndUserId(tripId, participantUserId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.PARTICIPANT_NOT_FOUND));

        participant.setRole(newRole);
        participantRepository.save(participant);

        log.info("Participant role updated: {} to {} in trip {}", participantUserId, newRole, tripId);
        return TripParticipantResponse.from(participant);
    }

    @Transactional
    public void removeParticipant(UUID tripId, UUID userId, UUID participantUserId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));

        TripParticipant currentUser = participantRepository.findByTripIdAndUserId(tripId, userId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED));

        if (currentUser.getRole() != ParticipantRole.CREATOR && currentUser.getRole() != ParticipantRole.ORGANIZER) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ORGANIZER_REQUIRED);
        }

        // Cannot remove creator
        if (trip.getCreator().getId().equals(participantUserId)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.CANNOT_REMOVE_CREATOR);
        }

        TripParticipant participant = participantRepository.findByTripIdAndUserId(tripId, participantUserId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.PARTICIPANT_NOT_FOUND));

        participant.setActive(false);
        participant.setLeftAt(OffsetDateTime.now());
        participantRepository.save(participant);

        // Remove from family if member
        Optional<Family> family = trip.getFamilies().stream()
                .filter(f -> f.getTrip().getId().equals(tripId))
                .filter(f -> familyMemberRepository.existsByFamilyIdAndUserId(f.getId(), participantUserId))
                .findFirst();
        family.ifPresent(f -> {
            familyMemberRepository.findByFamilyIdAndUserId(f.getId(), participantUserId)
                    .ifPresent(familyMemberRepository::delete);
        });

        log.info("Participant removed: {} from trip {}", participantUserId, tripId);
    }

    private void checkTripAccess(UUID tripId, UUID userId) {
        if (!participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(tripId, userId)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED);
        }
    }
}
