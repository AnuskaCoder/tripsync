package com.tripsync.trip;

import com.tripsync.auth.IntegrationTestBase;
import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.common.TripStatus;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class TripServiceIntegrationTest extends IntegrationTestBase {

    @Autowired
    private TripService tripService;

    @Autowired
    private UserRepository userRepository;

    private UUID createTestUser() {
        User user = User.builder()
                .email("tripcreator" + UUID.randomUUID() + "@example.com")
                .passwordHash("hashed")
                .fullName("Trip Creator")
                .build();
        return userRepository.save(user).getId();
    }

    @Test
    void createTrip_shouldCreateTripWithValidData() {
        UUID creatorId = createTestUser();

        TripCreateRequest request = TripCreateRequest.builder()
                .title("Test Trip")
                .description("A test trip")
                .destination("Paris, France")
                .startDate(LocalDate.now().plusDays(10))
                .endDate(LocalDate.now().plusDays(15))
                .currency("EUR")
                .estimatedBudgetMinor(5000000L)
                .timezone("Europe/Paris")
                .build();

        TripResponse response = tripService.createTrip(creatorId, request);

        assertThat(response).isNotNull();
        assertThat(response.getId()).isNotNull();
        assertThat(response.getTitle()).isEqualTo("Test Trip");
        assertThat(response.getDestination()).isEqualTo("Paris, France");
        assertThat(response.getCurrency()).isEqualTo("EUR");
        assertThat(response.getEstimatedBudgetMinor()).isEqualTo(5000000L);
        assertThat(response.getStatus()).isEqualTo(TripStatus.DRAFT);
    }

    @Test
    void createTrip_shouldFailWhenEndDateBeforeStartDate() {
        UUID creatorId = createTestUser();

        TripCreateRequest request = TripCreateRequest.builder()
                .title("Invalid Trip")
                .destination("Paris, France")
                .startDate(LocalDate.now().plusDays(10))
                .endDate(LocalDate.now().plusDays(5)) // Before start date
                .currency("EUR")
                .build();

        assertThatThrownBy(() -> tripService.createTrip(creatorId, request))
                .isInstanceOf(TripSyncException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.INVALID_TRIP_DATES);
    }

    @Test
    void getTrip_shouldReturnTripForCreator() {
        UUID creatorId = createTestUser();

        TripCreateRequest request = TripCreateRequest.builder()
                .title("My Trip")
                .destination("Tokyo, Japan")
                .startDate(LocalDate.now().plusDays(20))
                .endDate(LocalDate.now().plusDays(25))
                .currency("JPY")
                .build();

        TripResponse created = tripService.createTrip(creatorId, request);
        TripResponse fetched = tripService.getTrip(created.getId(), creatorId);

        assertThat(fetched.getId()).isEqualTo(created.getId());
        assertThat(fetched.getTitle()).isEqualTo("My Trip");
    }

    @Test
    void getTrip_shouldFailForUnauthorizedUser() {
        UUID creatorId = createTestUser();
        UUID otherUserId = createTestUser();

        TripCreateRequest request = TripCreateRequest.builder()
                .title("Private Trip")
                .destination("London, UK")
                .startDate(LocalDate.now().plusDays(10))
                .endDate(LocalDate.now().plusDays(15))
                .currency("GBP")
                .build();

        TripResponse created = tripService.createTrip(creatorId, request);

        assertThatThrownBy(() -> tripService.getTrip(created.getId(), otherUserId))
                .isInstanceOf(TripSyncException.class)
                .hasFieldOrPropertyWithValue("errorCode", ErrorCode.TRIP_ACCESS_DENIED);
    }

    @Test
    void updateTrip_shouldUpdateTripForOrganizer() {
        UUID creatorId = createTestUser();

        TripCreateRequest request = TripCreateRequest.builder()
                .title("Original Title")
                .destination("Berlin, Germany")
                .startDate(LocalDate.now().plusDays(10))
                .endDate(LocalDate.now().plusDays(15))
                .currency("EUR")
                .build();

        TripResponse created = tripService.createTrip(creatorId, request);

        TripUpdateRequest updateRequest = TripUpdateRequest.builder()
                .title("Updated Title")
                .description("Updated description")
                .build();

        TripResponse updated = tripService.updateTrip(created.getId(), creatorId, updateRequest);

        assertThat(updated.getTitle()).isEqualTo("Updated Title");
        assertThat(updated.getDescription()).isEqualTo("Updated description");
    }

    @Test
    void deleteTrip_shouldArchiveTripForCreator() {
        UUID creatorId = createTestUser();

        TripCreateRequest request = TripCreateRequest.builder()
                .title("Trip to Delete")
                .destination("Rome, Italy")
                .startDate(LocalDate.now().plusDays(10))
                .endDate(LocalDate.now().plusDays(15))
                .currency("EUR")
                .build();

        TripResponse created = tripService.createTrip(creatorId, request);

        tripService.deleteTrip(created.getId(), creatorId);

        TripResponse archived = tripService.getTrip(created.getId(), creatorId);
        assertThat(archived.getStatus()).isEqualTo(TripStatus.ARCHIVED);
    }
}