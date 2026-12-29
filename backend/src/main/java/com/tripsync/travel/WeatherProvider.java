package com.tripsync.travel;

public interface WeatherProvider {
    WeatherView getWeather(Double latitude, Double longitude, java.time.LocalDate date);
}
