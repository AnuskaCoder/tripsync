package com.tripsync.trip;

import com.tripsync.common.TripStatus;
import com.tripsync.user.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TripResponse {
    private UUID id;
    private UUID creatorId;
    private String title;
    private String description;
    private String destination;
    private LocalDate startDate;
    private LocalDate endDate;
    private String currency;
    private Long estimatedBudgetMinor;
    private TripStatus status;
    private String coverImageUrl;
    private String timezone;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
    private OffsetDateTime archivedAt;

    // Computed fields
    private Integer participantCount;
    private Integer expenseCount;
    private Long totalExpensesMinor;

    public static TripResponse from(Trip trip) {
        return TripResponse.builder()
                .id(trip.getId())
                .creatorId(trip.getCreator().getId())
                .title(trip.getTitle())
                .description(trip.getDescription())
                .destination(trip.getDestination())
                .startDate(trip.getStartDate())
                .endDate(trip.getEndDate())
                .currency(trip.getCurrency())
                .estimatedBudgetMinor(trip.getEstimatedBudgetMinor())
                .status(trip.getStatus())
                .coverImageUrl(trip.getCoverImageUrl())
                .timezone(trip.getTimezone())
                .createdAt(trip.getCreatedAt())
                .updatedAt(trip.getUpdatedAt())
                .archivedAt(trip.getArchivedAt())
                .build();
    }
}