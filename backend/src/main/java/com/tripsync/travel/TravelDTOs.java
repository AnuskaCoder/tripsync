package com.tripsync.travel;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

record PlaceView(UUID id, String name, String address, Double latitude, Double longitude,
                 Double rating, Integer userRatingsCount, DataSource dataSource) {}

record PlaceListResponse(List<PlaceView> places, Integer totalResults, DataSource dataSource) {}

record RouteRequest(String origin, String destination, String mode, String departureTime) {}

record RouteView(UUID id, String origin, String destination, String mode, DataSource dataSource,
                 double durationSeconds, long distanceMeters, List<String> steps,
                 double distanceKm, double durationMinutes) {}

record DirectionsResponse(RouteView route, String summary, DataSource dataSource) {}

record WeatherRequest(Double latitude, Double longitude, LocalDate date, Double temperatureC,
                      Double precipitationMm, Integer humidityPercent) {}

record WeatherView(String city, String description, double temperatureC, double feelsLikeC,
                   double precipitationMm, Integer humidityPercent, Integer windSpeedKmh,
                   boolean isEstimate, String dataSource) {}

record ElevationPoint(Double latitude, Double longitude, Double elevationMeters) {}

record ElevationView(List<ElevationPoint> points, DataSource dataSource) {}
