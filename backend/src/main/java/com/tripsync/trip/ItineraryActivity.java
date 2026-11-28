package com.tripsync.trip;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "itinerary_activities", indexes = {
        @Index(name = "idx_itinerary_activities_day_id", columnList = "day_id"),
        @Index(name = "idx_itinerary_activities_order", columnList = "order_index")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ItineraryActivity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "day_id", nullable = false)
    private ItineraryDay day;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(length = 500)
    private String location;

    private BigDecimal latitude;

    private BigDecimal longitude;

    private LocalTime startTime;

    private LocalTime endTime;

    @Column(name = "estimated_cost_minor")
    private Long estimatedCostMinor;

    @Column(length = 50)
    private String category;

    @Column(nullable = false)
    @Builder.Default
    private Integer priority = 1;

    @Column(name = "order_index", nullable = false)
    @Builder.Default
    private Integer orderIndex = 0;

    @Column(name = "is_flexible", nullable = false)
    @Builder.Default
    private boolean isFlexible = true;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;
}