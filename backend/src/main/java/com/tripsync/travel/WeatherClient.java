package com.tripsync.travel;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.UUID;

@Component
@ConditionalOnProperty(name = "app.weather.api-key")
public class WeatherClient {

    private static final Logger log = LoggerFactory.getLogger(WeatherClient.class);

    private final WebClient webClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;

    public WeatherClient(WebClient.Builder builder,
                         @Value("${app.weather.api-key:}") String apiKey,
                         ObjectMapper objectMapper) {
        this.apiKey = apiKey;
        this.objectMapper = objectMapper;
        this.webClient = builder.baseUrl("https://api.openweathermap.org/data/2.5/")
                .build();
    }

    public WeatherView getWeather(Double latitude, Double longitude, java.time.LocalDate date) {
        if (apiKey == null || apiKey.isBlank()) return estimateWeather(latitude, longitude, date);
        try {
            String unitsParam = "metric";
            JsonNode root = webClient.get()
                    .uri(b -> b.path("weather")
                            .queryParam("lat", latitude != null ? latitude.toString() : "0")
                            .queryParam("lon", longitude != null ? longitude.toString() : "0")
                            .queryParam("units", unitsParam)
                            .queryParam("key", apiKey)
                            .build())
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();
            if (root == null) return estimateWeather(latitude, longitude, date);
            JsonNode weather = root.path("weather").path(0);
            String description = weather.path("description").asText("Unknown");
            double temp = root.path("main").path("temp").asDouble(0);
            double feels = root.path("main").path("feels_like").asDouble(0);
            double precip = root.path("rain").path("1h").asDouble(0);
            double wind = root.path("wind").path("speed").asDouble(0);
            int humidity = root.path("main").path("humidity").asInt(0);
            return new WeatherView("Coordinates " + latitude + "," + longitude, description, temp, feels,
                    precip, humidity, (int) Math.round(wind * 3.6), false, "VERIFIED");
        } catch (Exception e) {
            log.warn("Weather API failed, using estimate: {}", e.getMessage());
            return estimateWeather(latitude, longitude, date);
        }
    }

    private WeatherView estimateWeather(Double latitude, Double longitude, java.time.LocalDate date) {
        double base = 22.0;
        if (latitude != null) {
            double absLat = Math.abs(latitude);
            base = 20.0 + 12.0 * Math.sin(Math.toRadians(absLat));
        }
        if (longitude != null && longitude > 100) base -= 3;
        double precip = (date != null && date.getDayOfMonth() % 7 == 0) ? 4.5 : 0;
        return new WeatherView("Coordinates " + latitude + "," + longitude, "Estimated (" + date + ")",
                Math.round(base * 10) / 10.0, Math.round((base - 2) * 10) / 10.0, precip, 60, 12, true, "ESTIMATE");
    }
}
