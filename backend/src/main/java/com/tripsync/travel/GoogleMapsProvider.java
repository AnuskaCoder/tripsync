package com.tripsync.travel;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class GoogleMapsProvider implements TravelProvider {

    private static final Logger log = LoggerFactory.getLogger(GoogleMapsProvider.class);

    private final GoogleMapsClient client;

    public GoogleMapsProvider(GoogleMapsClient client) {
        this.client = client;
    }

    @Override
    public List<PlaceView> searchPlaces(String origin, String destination, String keywords) {
        if (client == null || client.getApiKey() == null || client.getApiKey().isBlank()) {
            return List.of();
        }
        try {
            return client.searchPlaces(origin, destination, keywords);
        } catch (Exception e) {
            log.warn("Google Places search failed: {}", e.getMessage());
            return List.of();
        }
    }

    @Override
    public RouteView directions(String origin, String destination, String mode, String departureTime) {
        if (client == null || client.getApiKey() == null || client.getApiKey().isBlank()) {
            return null;
        }
        try {
            return client.directions(origin, destination, mode, departureTime);
        } catch (Exception e) {
            log.warn("Google Directions failed: {}", e.getMessage());
            return null;
        }
    }
}
