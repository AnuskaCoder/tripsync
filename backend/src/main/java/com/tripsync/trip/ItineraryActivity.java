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

    public UUID getId() { return id; }
    public void setId(UUID value) { id = value; }
    public ItineraryDay getDay() { return day; }
    public void setDay(ItineraryDay value) { day = value; }
    public String getTitle() { return title; }
    public void setTitle(String value) { title = value; }
    public String getDescription() { return description; }
    public void setDescription(String value) { description = value; }
    public String getLocation() { return location; }
    public void setLocation(String value) { location = value; }
    public java.math.BigDecimal getLatitude() { return latitude; }
    public void setLatitude(java.math.BigDecimal value) { latitude = value; }
    public java.math.BigDecimal getLongitude() { return longitude; }
    public void setLongitude(java.math.BigDecimal value) { longitude = value; }
    public java.time.LocalTime getStartTime() { return startTime; }
    public void setStartTime(java.time.LocalTime value) { startTime = value; }
    public java.time.LocalTime getEndTime() { return endTime; }
    public void setEndTime(java.time.LocalTime value) { endTime = value; }
    public Long getEstimatedCostMinor() { return estimatedCostMinor; }
    public void setEstimatedCostMinor(Long value) { estimatedCostMinor = value; }
    public String getCategory() { return category; }
    public void setCategory(String value) { category = value; }
    public Integer getPriority() { return priority; }
    public void setPriority(Integer value) { priority = value; }
    public Integer getOrderIndex() { return orderIndex; }
    public void setOrderIndex(Integer value) { orderIndex = value; }
    public boolean isFlexible() { return isFlexible; }
    public void setFlexible(boolean value) { isFlexible = value; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime value) { createdAt = value; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime value) { updatedAt = value; }
}