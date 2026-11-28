package com.tripsync.trip;

import com.tripsync.common.TripStatus;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TripUpdateRequest {
    @Size(min = 3, max = 100)
    private String title;

    @Size(max = 1000)
    private String description;

    @Size(min = 2, max = 255)
    private String destination;

    private LocalDate startDate;

    private LocalDate endDate;

    @Size(min = 3, max = 3)
    private String currency;

    @Min(0)
    private Long estimatedBudgetMinor;

    private TripStatus status;

    private String coverImageUrl;

    @Size(max = 50)
    private String timezone;
}