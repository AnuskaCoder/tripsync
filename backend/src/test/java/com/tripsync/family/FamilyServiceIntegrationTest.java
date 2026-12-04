package com.tripsync.family;

import com.tripsync.auth.IntegrationTestBase;
import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.trip.Trip;
import com.tripsync.trip.TripRepository;
import com.tripsync.trip.TripParticipant;
import com.tripsync.trip.TripParticipantRepository;
import com.tripsync.trip.ParticipantRole;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class FamilyServiceIntegrationTest extends IntegrationTestBase {

    @Autowired
    private FamilyService familyService;

    @Autowired
    private TripRepository tripRepository;

    @Autowired
    private TripParticipantRepository participantRepository;

    @Autowired
    private UserRepository userRepository;

    private UUID createUser(String email) {
        User user = User.builder()
                .email(email)
                .passwordHash("hashed")
                .fullName("User " + email)
                .build();
        return userRepository.save(user).getId();
    }

    private UUID createTrip(UUID creatorId) {
        Trip trip = Trip.builder()
                .creator(User.builder().id(creatorId).build())
                .title("Family Test Trip")
                .destination("Test Destination")
                .startDate(java.time.LocalDate.now().plusDays(10))
                .endDate(java.time.LocalDate.now().plusDays(15))
                .currency("INR")
                .build();
        return tripRepository.save(trip).getId();
    }

    private UUID addParticipant(UUID tripId, UUID userId, ParticipantRole role) {
        TripParticipant participant = TripParticipant.builder()
                .trip(Trip.builder().id(tripId).build())
                .user(User.builder().id(userId).build())
                .role(role)
                .build();
        return participantRepository.save(participant).getId();
    }

    @Test
    void createFamily_shouldCreateFamilyWithRepresentative() {
        UUID creatorId = createUser("creator@example.com");
        UUID tripId = createTrip(creatorId);
        addParticipant(tripId, creatorId, ParticipantRole.CREATOR);

        FamilyCreateRequest request = FamilyCreateRequest.builder()
                .name("Smith Family")
                .build();

        FamilyResponse response = familyService.createFamily(tripId, creatorId, request);

        assertThat(response).isNotNull();
        assertThat(response.getName()).isEqualTo("Smith Family");
        assertThat(response.getRepresentativeId()).isEqualTo(creatorId);
        assertThat(response.getMemberCount()).isEqualTo(1);
    }

    @Test
    void createFamily_shouldAllowCustomRepresentative() {
        UUID creatorId = createUser("creator@example.com");
        UUID repId = createUser("rep@example.com");
        UUID tripId = createTrip(creatorId);
        addParticipant(tripId, creatorId, ParticipantRole.CREATOR);
        addParticipant(tripId, repId, ParticipantRole.ORGANIZER);

        FamilyCreateRequest request = FamilyCreateRequest.builder()
                .name("Johnson Family")
                .representativeId(repId)
                .build();

        FamilyResponse response = familyService.createFamily(tripId, creatorId, request);

        assertThat(response.getRepresentativeId()).isEqualTo(repId);
    }

    @Test
    void createFamily_shouldFailForNonOrganizer() {
        UUID creatorId = createUser("creator@example.com");
        UUID memberId = createUser("member@example.com");
        UUID tripId = createTrip(creatorId);
        addParticipant(tripId, creatorId, ParticipantRole.CREATOR);
        addParticipant(tripId, memberId, ParticipantRole.INDIVIDUAL);

        FamilyCreateRequest request = FamilyCreateRequest.builder()
                .name("Member Family")
                .build();

        assertThatThrownBy(() -> familyService.createFamily(tripId, memberId, request))
                .isInstanceOf(TripSyncException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.TRIP_ORGANIZER_REQUIRED);
    }

    @Test
    void addMember_shouldAddUserToFamily() {
        UUID creatorId = createUser("creator@example.com");
        UUID memberId = createUser("member@example.com");
        UUID tripId = createTrip(creatorId);
        addParticipant(tripId, creatorId, ParticipantRole.CREATOR);
        addParticipant(tripId, memberId, ParticipantRole.INDIVIDUAL);

        FamilyResponse family = familyService.createFamily(tripId, creatorId, 
                FamilyCreateRequest.builder().name("Test Family").build());

        FamilyMemberAddRequest addRequest = FamilyMemberAddRequest.builder()
                .userId(memberId)
                .relation("Spouse")
                .isAdult(true)
                .build();

        FamilyMemberResponse response = familyService.addMember(family.getId(), creatorId, addRequest);

        assertThat(response).isNotNull();
        assertThat(response.getUserId()).isEqualTo(memberId);
        assertThat(response.getRelation()).isEqualTo("Spouse");
    }

    @Test
    void addMember_shouldFailForNonParticipant() {
        UUID creatorId = createUser("creator@example.com");
        UUID outsiderId = createUser("outsider@example.com");
        UUID tripId = createTrip(creatorId);
        addParticipant(tripId, creatorId, ParticipantRole.CREATOR);

        FamilyResponse family = familyService.createFamily(tripId, creatorId,
                FamilyCreateRequest.builder().name("Test Family").build());

        FamilyMemberAddRequest addRequest = FamilyMemberAddRequest.builder()
                .userId(outsiderId)
                .build();

        assertThatThrownBy(() -> familyService.addMember(family.getId(), creatorId, addRequest))
                .isInstanceOf(TripSyncException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.TRIP_ACCESS_DENIED);
    }

    @Test
    void removeMember_shouldRemoveMemberFromFamily() {
        UUID creatorId = createUser("creator@example.com");
        UUID memberId = createUser("member@example.com");
        UUID tripId = createTrip(creatorId);
        addParticipant(tripId, creatorId, ParticipantRole.CREATOR);
        addParticipant(tripId, memberId, ParticipantRole.INDIVIDUAL);

        FamilyResponse family = familyService.createFamily(tripId, creatorId,
                FamilyCreateRequest.builder().name("Test Family").build());
        
        familyService.addMember(family.getId(), creatorId,
                FamilyMemberAddRequest.builder().userId(memberId).build());

        // Remove member
        familyService.removeMember(family.getId(), memberId, creatorId);

        // Verify removed
        FamilyResponse updated = familyService.getFamily(family.getId(), creatorId);
        assertThat(updated.getMemberCount()).isEqualTo(1);
    }

    @Test
    void removeMember_shouldFailForRepresentative() {
        UUID creatorId = createUser("creator@example.com");
        UUID repId = createUser("rep@example.com");
        UUID tripId = createTrip(creatorId);
        addParticipant(tripId, creatorId, ParticipantRole.CREATOR);
        addParticipant(tripId, repId, ParticipantRole.ORGANIZER);

        FamilyResponse family = familyService.createFamily(tripId, creatorId,
                FamilyCreateRequest.builder().name("Test Family").representativeId(repId).build());

        assertThatThrownBy(() -> familyService.removeMember(family.getId(), repId, creatorId))
                .isInstanceOf(TripSyncException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.CANNOT_REMOVE_REPRESENTATIVE);
    }
}