package com.tripsync.travel;

public interface TravelProvider {
    java.util.List<PlaceView> searchPlaces(String origin, String destination, String keywords);
    RouteView directions(String origin, String destination, String mode, String departureTime);
}
