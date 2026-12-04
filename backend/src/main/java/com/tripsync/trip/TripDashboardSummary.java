package com.tripsync.trip;

import com.tripsync.common.TripStatus;
import com.tripsync.user.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TripDashboardSummary {
    private TripSummary trip;
    private Long totalExpensesMinor;
    private Long estimatedBudgetMinor;
    private Integer budgetUsedPercentage;
    private Integer participantCount;
    private Integer familyCount;
    private List<ItineraryActivity> upcomingActivities;
    private Long expenseCount;
    private List<ParticipantBalance> balances;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TripSummary {
        private UUID id;
        private UUID creatorId;
        private String title;
        private String destination;
        private LocalDate startDate;
        private LocalDate endDate;
        private String currency;
        private Long estimatedBudgetMinor;
        private TripStatus status;
        private String coverImageUrl;
        private Integer participantCount;
        private Integer expenseCount;
        private Long totalExpensesMinor;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ParticipantBalance {
        private UUID userId;
        private User user;
        private Long totalPaidMinor;
        private Long totalShareMinor;
        private Long balanceMinor;
        private Boolean isFamily;
        private UUID familyId;
        private String familyName;
    }
}