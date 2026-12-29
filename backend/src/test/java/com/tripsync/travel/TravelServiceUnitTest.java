package com.tripsync.travel;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class TravelServiceUnitTest {

    @Test
    void haversineDistanceCalculatesReasonableKilometers() {
        double km = HaversineUtils.distanceKm(19.0760, 72.8777, 15.2993, 74.1240);
        assertThat(km).isBetween(430.0, 460.0);
    }

    @Test
    void haversineZeroDistanceForSamePoint() {
        double km = HaversineUtils.distanceKm(12.9716, 77.5946, 12.9716, 77.5946);
        assertThat(km).isEqualTo(0.0);
    }
}
