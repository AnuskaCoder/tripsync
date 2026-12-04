package com.tripsync.trip;

import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import com.tripsync.auth.AuthService;
import com.tripsync.family.Family;
import com.tripsync.family.FamilyService;
import com.tripsync.family.FamilyRepository;
import com.tripsync.family.FamilyMemberAddRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class InvitationService {

    private final TripInvitationRepository invitationRepository;
    private final TripParticipantRepository participantRepository;
    private final TripRepository tripRepository;
    private final UserRepository userRepository;
    private final AuthService authService;
    private final FamilyService familyService;
    private final FamilyRepository familyRepository;

    @Transactional
    public TripInvitation createInvitation(UUID tripId, UUID invitedById, InvitationCreateRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.TRIP_NOT_FOUND));

        // Check if user is already a participant
        if (participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(tripId, invitedById)) {
            // Allow organizers to invite others
        }

        // Check if invitation already exists
        if (invitationRepository.findPendingByTripAndEmail(tripId, request.getEmail()).isPresent()) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.ALREADY_PARTICIPANT, "Invitation already pending");
        }

        // Check if user exists and is already a participant
        userRepository.findByEmail(request.getEmail()).ifPresent(existingUser -> {
            if (participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(tripId, existingUser.getId())) {
                throw new TripSyncException(com.tripsync.common.ErrorCode.ALREADY_PARTICIPANT, "User is already a participant");
            }
        });

        Family family = null;
        if (request.getFamilyId() != null) {
            if (!familyService.getFamily(request.getFamilyId(), invitedById).getTripId().equals(tripId)) {
                throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED, "Family not in this trip");
            }
            family = familyRepository.findById(request.getFamilyId())
                    .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.FAMILY_NOT_FOUND));
            if (!family.getTrip().getId().equals(tripId)) {
                throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED, "Family not in this trip");
            }
        }

        String token = generateToken();
        OffsetDateTime expiresAt = OffsetDateTime.now().plusDays(7);

        TripInvitation invitation = TripInvitation.builder()
                .trip(trip)
                .invitedBy(User.builder().id(invitedById).build())
                .email(request.getEmail().toLowerCase())
                .token(token)
                .role(request.getRole())
                .family(family)
                .expiresAt(expiresAt)
                .build();

        invitation = invitationRepository.save(invitation);
        
        // TODO: Send invitation email
        log.info("Invitation created for {} to trip {}", request.getEmail(), tripId);
        return invitation;
    }

    public TripInvitation validateInvitation(String token) {
        TripInvitation invitation = invitationRepository.findByToken(token)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.INVITATION_NOT_FOUND));

        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.INVITATION_ALREADY_USED, "Invitation already used");
        }

        if (invitation.isExpired()) {
            invitation.setStatus(InvitationStatus.EXPIRED);
            invitationRepository.save(invitation);
            throw new TripSyncException(com.tripsync.common.ErrorCode.INVITATION_EXPIRED);
        }

        return invitation;
    }

    @Transactional
    public User acceptInvitation(String token, InvitationAcceptRequest request) {
        TripInvitation invitation = validateInvitation(token);

        // Register or find user
        User user = userRepository.findByEmail(invitation.getEmail())
                .orElseGet(() -> {
                    User newUser = User.builder()
                            .email(invitation.getEmail())
                            .fullName(request.getFullName())
                            .passwordHash(authService.encodePassword(request.getPassword()))
                            .roles(new java.util.HashSet<>(java.util.Set.of(com.tripsync.auth.UserRole.USER)))
                            .build();
                    return userRepository.save(newUser);
                });

        // Check if already participant
        if (participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(invitation.getTrip().getId(), user.getId())) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.ALREADY_PARTICIPANT);
        }

        // Add as participant
        TripParticipant participant = TripParticipant.builder()
                .trip(invitation.getTrip())
                .user(user)
                .role(invitation.getRole())
                .build();
        participantRepository.save(participant);

        // Add to family if specified
        if (invitation.getFamily() != null) {
            familyService.addMember(invitation.getFamily().getId(), user.getId(),
                    FamilyMemberAddRequest.builder()
                            .userId(user.getId())
                            .relation("Member")
                            .isAdult(true)
                            .build());
        }

        // Update invitation status
        invitation.setStatus(InvitationStatus.ACCEPTED);
        invitation.setAcceptedAt(OffsetDateTime.now());
        invitationRepository.save(invitation);

        log.info("Invitation accepted by {} for trip {}", user.getEmail(), invitation.getTrip().getId());
        return user;
    }

    @Transactional
    public void declineInvitation(String token) {
        TripInvitation invitation = validateInvitation(token);
        invitation.setStatus(InvitationStatus.DECLINED);
        invitationRepository.save(invitation);
    }

    @Transactional
    public void revokeInvitation(UUID invitationId, UUID userId) {
        TripInvitation invitation = invitationRepository.findById(invitationId)
                .orElseThrow(() -> new TripSyncException(com.tripsync.common.ErrorCode.INVITATION_NOT_FOUND));

        // Check if user is trip organizer or invitation creator
        if (!invitation.getInvitedBy().getId().equals(userId) && 
            !invitation.getTrip().getCreator().getId().equals(userId)) {
            throw new TripSyncException(com.tripsync.common.ErrorCode.TRIP_ACCESS_DENIED);
        }

        invitation.setStatus(InvitationStatus.REVOKED);
        invitationRepository.save(invitation);
    }

    private String generateToken() {
        return UUID.randomUUID().toString() + UUID.randomUUID().toString();
    }
}