package com.tripsync.trip;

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
public class TripCreateRequest {
    @NotBlank
    @Size(min = 3, max = 100)
    private String title;

    @Size(max = 1000)
    private String description;

    @NotBlank
    @Size(min = 2, max = 255)
    private String destination;

    @NotNull
    private LocalDate startDate;

    @NotNull
    private LocalDate endDate;

    @Size(min = 3, max = 3)
    private String currency = "INR";

    @Min(0)
    private Long estimatedBudgetMinor;

    @Size(max = 50)
    private String timezone = "UTC";
}