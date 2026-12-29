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
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Component
@ConditionalOnProperty(name = "app.google-maps.api-key")
public class GoogleMapsClient {

    private static final Logger log = LoggerFactory.getLogger(GoogleMapsClient.class);

    private final WebClient webClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;

    public GoogleMapsClient(WebClient.Builder builder,
                           @Value("${app.google-maps.api-key:}") String apiKey,
                           ObjectMapper objectMapper) {
        this.apiKey = apiKey;
        this.objectMapper = objectMapper;
        this.webClient = builder.baseUrl("https://maps.googleapis.com/maps/api/")
                .build();
    }

    public String getApiKey() {
        return apiKey;
    }

    public List<PlaceView> searchPlaces(String origin, String destination, String keywords) {
        if (apiKey == null || apiKey.isBlank()) return List.of();
        String text = "from:" + origin + " to:" + destination + " keywords:" + keywords;
        try {
            JsonNode root = webClient.get()
                    .uri(b -> b.path("place/details/json")
                            .queryParam("input", text)
                            .queryParam("types", "point_of_interest")
                            .queryParam("key", apiKey)
                            .build())
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();
            if (root == null) return List.of();
            JsonNode results = root.get("results");
            if (results == null || !results.isArray()) return List.of();
            List<PlaceView> out = new ArrayList<>();
            for (JsonNode r : results) {
                JsonNode loc = r.get("geometry") != null ? r.get("geometry").get("location") : null;
                JsonNode named = r.get("named_place") != null ? r.get("named_place") : null;
                JsonNode addr = r.get("formatted_address") != null ? r.get("formatted_address")
                        : (r.has("address_components") ? r.get("address_components") : null);
                out.add(new PlaceView(
                        UUID.randomUUID(),
                        named != null && named.get("name") != null ? named.get("name").asText()
                                : (r.get("name") != null ? r.get("name").asText() : "Place"),
                        addr != null ? addr.toString() : "",
                        loc != null && loc.get("latitude") != null ? loc.get("latitude").asDouble() : null,
                        loc != null && loc.get("longitude") != null ? loc.get("longitude").asDouble() : null,
                        null, null, DataSource.VERIFIED));
            }
            return out;
        } catch (Exception e) {
            log.warn("Google Places search failed: {}", e.getMessage());
            return List.of();
        }
    }

    public RouteView directions(String origin, String destination, String mode, String departureTime) {
        if (apiKey == null || apiKey.isBlank()) return null;
        try {
            JsonNode root = webClient.get()
                    .uri(b -> b.path("directions/json")
                            .queryParam("origin", origin)
                            .queryParam("destination", destination)
                            .queryParam("mode", mode)
                            .queryParam("key", apiKey)
                            .queryParamIfPresent("departure_time", departureTime != null && !departureTime.isBlank()
                                    ? java.util.Optional.of(org.springframework.web.util.UriUtils.encodeQueryParam(departureTime, java.nio.charset.StandardCharsets.UTF_8))
                                    : java.util.Optional.empty())
                            .build())
                    .retrieve()
                    .bodyToMono(JsonNode.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();
            if (root == null) return null;
            JsonNode status = root.get("status");
            if (status == null || !"OK".equalsIgnoreCase(status.asText())) return null;
            JsonNode routes = root.get("routes");
            if (routes == null || !routes.isArray() || routes.isEmpty()) return null;
            JsonNode route = routes.get(0);
            JsonNode legs = route.get("legs");
            if (legs == null || !legs.isArray() || legs.isEmpty()) return null;
            JsonNode leg = legs.get(0);
            JsonNode distance = leg.get("distance");
            JsonNode duration = leg.get("duration");
            long distanceMeters = distance != null && distance.get("value") != null ? distance.get("value").asLong() : 0;
            double durationSeconds = duration != null && duration.get("value") != null ? duration.get("value").asDouble() : 0;
            List<String> steps = new ArrayList<>();
            JsonNode legSteps = leg.get("steps");
            if (legSteps != null && legSteps.isArray()) {
                for (JsonNode s : legSteps) {
                    JsonNode inst = s.get("html_instructions");
                    if (inst != null && !inst.isNull()) {
                        steps.add(inst.asText().replaceAll("<[^>]*>", ""));
                    }
                }
            }
            return new RouteView(UUID.randomUUID(), origin, destination, mode, DataSource.VERIFIED,
                    durationSeconds, distanceMeters, steps,
                    distanceMeters / 1000.0, durationSeconds / 60.0);
        } catch (Exception e) {
            log.warn("Google Directions failed: {}", e.getMessage());
            return null;
        }
    }
}
