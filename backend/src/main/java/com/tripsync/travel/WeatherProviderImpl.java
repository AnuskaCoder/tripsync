package com.tripsync.travel;

import org.springframework.stereotype.Service;

@Service
public class WeatherProviderImpl implements WeatherProvider {

    private final WeatherClient client;

    public WeatherProviderImpl(WeatherClient client) {
        this.client = client;
    }

    @Override
    public WeatherView getWeather(Double latitude, Double longitude, java.time.LocalDate date) {
        if (client == null) return estimate(latitude, longitude, date);
        return client.getWeather(latitude, longitude, date);
    }

    private WeatherView estimate(Double latitude, Double longitude, java.time.LocalDate date) {
        double base = 22.0;
        if (latitude != null) base = 20.0 + 12.0 * Math.sin(Math.toRadians(Math.abs(latitude)));
        double precip = (date != null && date.getDayOfMonth() % 7 == 0) ? 4.5 : 0;
        return new WeatherView("Coordinates " + latitude + "," + longitude, "Estimated (" + date + ")",
                Math.round(base * 10) / 10.0, Math.round((base - 2) * 10) / 10.0, precip, 60, 12, true, "ESTIMATE");
    }
}
