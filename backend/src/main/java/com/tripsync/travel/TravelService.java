package com.tripsync.travel;

import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class TravelService {

    private final GoogleMapsProvider googleMapsProvider;
    private final WeatherProvider weatherProvider;

    public TravelService(GoogleMapsProvider googleMapsProvider, WeatherProvider weatherProvider) {
        this.googleMapsProvider = googleMapsProvider;
        this.weatherProvider = weatherProvider;
    }

    public PlaceListResponse places(String origin, String destination, String keywords) {
        List<PlaceView> places = new ArrayList<>();
        if (origin != null && !origin.isBlank() && destination != null && !destination.isBlank()
                && keywords != null && !keywords.isBlank()) {
            places = googleMapsProvider.searchPlaces(origin, destination, keywords);
        }
        if (places.isEmpty()) {
            places.add(new PlaceView(UUID.randomUUID(), destination, "Estimated destination", null, null,
                    null, null, DataSource.ESTIMATE));
            return new PlaceListResponse(places, 1, DataSource.ESTIMATE);
        }
        return new PlaceListResponse(places, places.size(), DataSource.VERIFIED);
    }

    public RouteView route(String origin, String destination, String mode, String departureTime) {
        if (origin == null || origin.isBlank() || destination == null || destination.isBlank()) {
            throw new IllegalArgumentException("Origin and destination are required");
        }
        String resolvedMode = resolveMode(mode);
        RouteView route = googleMapsProvider.directions(origin, destination, resolvedMode, departureTime);
        if (route == null || route.dataSource() != DataSource.VERIFIED) {
            return new RouteView(UUID.randomUUID(), origin, destination, resolvedMode, DataSource.ESTIMATE,
                    0, 0, List.of(), 0, 0);
        }
        return route;
    }

    public WeatherView weather(Double latitude, Double longitude, LocalDate date) {
        return weatherProvider.getWeather(latitude, longitude, date);
    }

    public ElevationView elevation(List<double[]> points) {
        if (points == null || points.size() < 2) {
            return new ElevationView(List.of(), DataSource.ESTIMATE);
        }
        List<ElevationPoint> result = new ArrayList<>();
        for (double[] p : points) {
            result.add(new ElevationPoint(p[0], p[1], java.lang.Double.valueOf(0)));
        }
        return new ElevationView(result, DataSource.ESTIMATE);
    }

    private String resolveMode(String mode) {
        if (mode == null || mode.isBlank()) return "driving";
        switch (mode.toLowerCase()) {
            case "walking", "pedestrian" -> { return "walking"; }
            case "bicycle" -> { return "bicycling"; }
            case "transit" -> { return "transit"; }
            default -> { return "driving"; }
        }
    }
}
