package com.tripsync.trip;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tripsync.ai.provider.AiProvider;
import com.tripsync.ai.provider.AiProviderFactory;
import com.tripsync.ai.provider.ChatCompletionRequest;
import com.tripsync.ai.provider.ChatMessage;
import com.tripsync.common.ErrorCode;
import com.tripsync.common.TripSyncException;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class ItineraryService {

    private final TripRepository tripRepository;
    private final TripParticipantRepository participantRepository;
    private final TripItineraryRepository itineraryRepository;
    private final ItineraryDayRepository dayRepository;
    private final ItineraryActivityRepository activityRepository;
    private final ActivityProgressRepository progressRepository;
    private final UserRepository userRepository;
    private final AiProviderFactory providerFactory;
    private final ObjectMapper objectMapper;

    // ================= DTOs =================

    public record ActivityView(UUID id, UUID dayId, String title, String description, String location,
                               BigDecimal latitude, BigDecimal longitude, String startTime, String endTime,
                               Long estimatedCostMinor, String category, Integer priority, Integer orderIndex,
                               boolean isFlexible, String status, String myStatus) {}

    public record DayView(UUID id, UUID itineraryId, Integer dayNumber, LocalDate date, String notes,
                          List<ActivityView> activities) {}

    public record ItineraryView(UUID id, UUID tripId, String title, String description, boolean isActive,
                                boolean aiGenerated, Integer version, List<DayView> days) {}

    public record ProgressView(UUID itineraryId, long totalActivities, Map<String, Long> counts,
                               List<Map<String, Object>> activities) {}

    public record DailySummaryView(LocalDate date, UUID itineraryId, long totalActivities,
                                   long completedActivities, long estimatedCostMinor,
                                   List<ActivityView> activities) {}

    public record DayRequest(Integer dayNumber, LocalDate date, String notes) {}

    public record ActivityRequest(String title, String description, String location,
                                  BigDecimal latitude, BigDecimal longitude,
                                  LocalTime startTime, LocalTime endTime,
                                  Long estimatedCostMinor, String category,
                                  Integer priority, Boolean isFlexible) {}

    public record ProgressRequest(ActivityStatus status, String notes,
                                  OffsetDateTime actualStart, OffsetDateTime actualEnd) {}

    public record CheckInRequest(String notes) {}

    public record RegenerateRequest(String provider, String model) {}

    public record CreateItineraryRequest(String title, String description) {}

    // ================= Manual CRUD =================

    @Transactional
    public ItineraryView createItinerary(UUID tripId, UUID userId, CreateItineraryRequest req) {
        Trip trip = requireTrip(tripId, userId);
        itineraryRepository.findActiveByTripId(tripId).ifPresent(prev -> {
            prev.setActive(false);
            itineraryRepository.save(prev);
        });
        TripItinerary it = TripItinerary.builder()
                .trip(trip)
                .version(itineraryRepository.findMaxVersionByTripId(tripId).orElse(0) + 1)
                .title(req.title() != null && !req.title().isBlank() ? req.title() : "Itinerary")
                .description(req.description())
                .isActive(true)
                .aiGenerated(false)
                .generatedBy(userRepository.findById(userId)
                        .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND)))
                .build();
        return toView(itineraryRepository.save(it));
    }

    @Transactional
    public DayView createDay(UUID tripId, UUID itineraryId, UUID userId, DayRequest req) {
        requireItinerary(tripId, itineraryId, userId);
        ItineraryDay day = ItineraryDay.builder()
                .itinerary(refItinerary(itineraryId))
                .dayNumber(req.dayNumber() != null ? req.dayNumber() : 1)
                .date(req.date())
                .notes(req.notes())
                .build();
        return toDayView(dayRepository.save(day), null, userId);
    }

    @Transactional
    public DayView updateDay(UUID tripId, UUID itineraryId, UUID dayId, UUID userId, DayRequest req) {
        requireItinerary(tripId, itineraryId, userId);
        ItineraryDay day = dayRepository.findByIdAndItineraryId(dayId, itineraryId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Day not found"));
        if (req.dayNumber() != null) day.setDayNumber(req.dayNumber());
        if (req.date() != null) day.setDate(req.date());
        if (req.notes() != null) day.setNotes(req.notes());
        return toDayView(dayRepository.save(day), null, userId);
    }

    @Transactional
    public void deleteDay(UUID tripId, UUID itineraryId, UUID dayId, UUID userId) {
        requireItinerary(tripId, itineraryId, userId);
        ItineraryDay day = dayRepository.findByIdAndItineraryId(dayId, itineraryId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Day not found"));
        dayRepository.delete(day);
    }

    @Transactional
    public ActivityView createActivity(UUID tripId, UUID itineraryId, UUID dayId, UUID userId, ActivityRequest req) {
        requireItinerary(tripId, itineraryId, userId);
        ItineraryDay day = dayRepository.findByIdAndItineraryId(dayId, itineraryId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Day not found"));
        long order = activityRepository.findByDayIdOrderByOrderIndexAsc(dayId).size();
        ItineraryActivity a = applyRequest(ItineraryActivity.builder()
                .day(day)
                .orderIndex((int) order)
                .priority(1)
                .isFlexible(true)
                .build(), req, true);
        return toActivityView(activityRepository.save(a), ActivityStatus.PLANNED, null);
    }

    @Transactional
    public ActivityView updateActivity(UUID tripId, UUID itineraryId, UUID activityId, UUID userId, ActivityRequest req) {
        requireItinerary(tripId, itineraryId, userId);
        ItineraryActivity a = activityRepository.findByIdAndItineraryId(activityId, itineraryId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Activity not found"));
        applyRequest(a, req, false);
        ActivityView v = toActivityView(activityRepository.save(a), derivedStatus(activityId), myStatus(activityId, userId));
        return v;
    }

    @Transactional
    public void deleteActivity(UUID tripId, UUID itineraryId, UUID activityId, UUID userId) {
        requireItinerary(tripId, itineraryId, userId);
        ItineraryActivity a = activityRepository.findByIdAndItineraryId(activityId, itineraryId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Activity not found"));
        activityRepository.delete(a);
    }

    @Transactional
    public DayView regenerateDay(UUID tripId, UUID itineraryId, UUID dayId, UUID userId, RegenerateRequest req) {
        Trip trip = requireItinerary(tripId, itineraryId, userId);
        ItineraryDay day = dayRepository.findByIdAndItineraryId(dayId, itineraryId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Day not found"));

        String prompt = "Regenerate activities for day " + day.getDayNumber()
                + (day.getDate() != null ? " (" + day.getDate() + ")" : "")
                + " of trip \"" + trip.getTitle() + "\" to " + trip.getDestination() + ". "
                + "Existing notes: " + (day.getNotes() != null ? day.getNotes() : "none") + ". "
                + "Output ONLY a JSON array of activities with fields: title, description, location, "
                + "startTime (HH:mm or null), endTime (HH:mm or null), estimatedCostMinor (integer minor units or null), "
                + "category, priority (1-3), isFlexible (boolean).";

        AiProvider provider = (req != null && req.provider() != null && !req.provider().isBlank())
                ? providerFactory.getProvider(req.provider())
                : providerFactory.getDefaultProvider();
        var response = provider.chatCompletion(new ChatCompletionRequest(
                List.of(new ChatMessage("system", "You are an expert travel planner. Output ONLY valid JSON.", null, null, null),
                        new ChatMessage("user", prompt, null, null, null)),
                req != null ? req.model() : null, 0.7, 2000, 1.0, null, null));
        String content = response.choices().get(0).message().content();
        JsonNode json;
        try {
            String s = content.trim().replaceFirst("^```json", "").replaceFirst("^```", "").replaceFirst("```$", "").trim();
            json = objectMapper.readTree(s);
        } catch (Exception e) {
            throw new TripSyncException(ErrorCode.AI_INVALID_RESPONSE, "AI returned invalid JSON for day regeneration");
        }
        if (!json.isArray()) {
            throw new TripSyncException(ErrorCode.AI_INVALID_RESPONSE, "AI response was not a JSON array");
        }

        activityRepository.deleteAll(activityRepository.findByDayIdOrderByOrderIndexAsc(dayId));
        int order = 0;
        for (JsonNode node : json) {
            ItineraryActivity a = ItineraryActivity.builder()
                    .day(day)
                    .title(node.hasNonNull("title") ? node.get("title").asText() : "Activity")
                    .description(node.hasNonNull("description") ? node.get("description").asText() : null)
                    .location(node.hasNonNull("location") ? node.get("location").asText() : null)
                    .startTime(node.hasNonNull("startTime") && !node.get("startTime").asText().isBlank()
                            ? LocalTime.parse(node.get("startTime").asText()) : null)
                    .endTime(node.hasNonNull("endTime") && !node.get("endTime").asText().isBlank()
                            ? LocalTime.parse(node.get("endTime").asText()) : null)
                    .estimatedCostMinor(node.hasNonNull("estimatedCostMinor") ? node.get("estimatedCostMinor").asLong() : null)
                    .category(node.hasNonNull("category") ? node.get("category").asText() : null)
                    .priority(node.hasNonNull("priority") ? node.get("priority").asInt() : 1)
                    .orderIndex(order++)
                    .isFlexible(node.hasNonNull("isFlexible") ? node.get("isFlexible").asBoolean() : true)
                    .build();
            activityRepository.save(a);
        }
        log.info("Regenerated day {} of itinerary {} for trip {}", dayId, itineraryId, tripId);
        return toDayView(day, null, userId);
    }

    // ================= Progress =================

    @Transactional
    public ActivityProgress updateProgress(UUID tripId, UUID activityId, UUID userId, ProgressRequest req) {
        requireActivityInTrip(tripId, activityId);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));
        ActivityProgress p = progressRepository.findByActivityIdAndUserId(activityId, userId)
                .orElseGet(() -> ActivityProgress.builder()
                        .activity(activityRepository.findById(activityId).orElseThrow())
                        .user(user)
                        .status(ActivityStatus.PLANNED)
                        .build());
        if (req.status() != null) p.setStatus(req.status());
        if (req.notes() != null) p.setNotes(req.notes());
        if (req.actualStart() != null) p.setActualStart(req.actualStart());
        if (req.actualEnd() != null) p.setActualEnd(req.actualEnd());
        if (p.getStatus() == ActivityStatus.IN_PROGRESS && p.getActualStart() == null) p.setActualStart(OffsetDateTime.now());
        if (p.getStatus() == ActivityStatus.COMPLETED && p.getActualEnd() == null) p.setActualEnd(OffsetDateTime.now());
        return progressRepository.save(p);
    }

    @Transactional
    public ActivityProgress checkIn(UUID tripId, UUID activityId, UUID userId, CheckInRequest req) {
        return updateProgress(tripId, activityId, userId,
                new ProgressRequest(ActivityStatus.COMPLETED, req != null ? req.notes() : null, null, OffsetDateTime.now()));
    }

    public ProgressView getProgress(UUID tripId, UUID userId) {
        requireTrip(tripId, userId);
        TripItinerary active = itineraryRepository.findActiveByTripId(tripId).orElse(null);
        Map<String, Long> counts = new LinkedHashMap<>();
        for (ActivityStatus s : ActivityStatus.values()) counts.put(s.name(), 0L);
        List<Map<String, Object>> acts = new ArrayList<>();
        long total = 0;
        if (active != null) {
            for (ItineraryDay d : dayRepository.findByItineraryIdOrderByDayNumberAsc(active.getId())) {
                for (ItineraryActivity a : activityRepository.findByDayIdOrderByOrderIndexAsc(d.getId())) {
                    ActivityStatus derived = derivedStatus(a.getId());
                    counts.merge(derived.name(), 1L, Long::sum);
                    total++;
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("activityId", a.getId());
                    m.put("title", a.getTitle());
                    m.put("status", derived.name());
                    String mine = myStatus(a.getId(), userId);
                    m.put("myStatus", mine);
                    acts.add(m);
                }
            }
        }
        return new ProgressView(active != null ? active.getId() : null, total, counts, acts);
    }

    public DailySummaryView getDailySummary(UUID tripId, UUID userId, LocalDate date) {
        requireTrip(tripId, userId);
        LocalDate d = date != null ? date : LocalDate.now();
        TripItinerary active = itineraryRepository.findActiveByTripId(tripId).orElse(null);
        List<ActivityView> views = new ArrayList<>();
        long completed = 0;
        long cost = 0;
        if (active != null) {
            for (ItineraryDay day : dayRepository.findByItineraryIdOrderByDayNumberAsc(active.getId())) {
                if (!d.equals(day.getDate())) continue;
                for (ItineraryActivity a : activityRepository.findByDayIdOrderByOrderIndexAsc(day.getId())) {
                    ActivityStatus derived = derivedStatus(a.getId());
                    if (derived == ActivityStatus.COMPLETED) completed++;
                    if (a.getEstimatedCostMinor() != null) cost += a.getEstimatedCostMinor();
                    views.add(toActivityView(a, derived, myStatus(a.getId(), userId)));
                }
            }
        }
        return new DailySummaryView(d, active != null ? active.getId() : null, views.size(), completed, cost, views);
    }

    // ================= Helpers =================

    private Trip requireTrip(UUID tripId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkAccess(trip, userId);
        return trip;
    }

    private Trip requireItinerary(UUID tripId, UUID itineraryId, UUID userId) {
        Trip trip = requireTrip(tripId, userId);
        itineraryRepository.findByIdAndTripId(itineraryId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Itinerary not found"));
        return trip;
    }

    private void requireActivityInTrip(UUID tripId, UUID activityId) {
        ItineraryActivity a = activityRepository.findById(activityId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Activity not found"));
        if (a.getDay() == null || a.getDay().getItinerary() == null
                || a.getDay().getItinerary().getTrip() == null
                || !tripId.equals(a.getDay().getItinerary().getTrip().getId())) {
            throw new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Activity not found");
        }
    }

    private TripItinerary refItinerary(UUID itineraryId) {
        TripItinerary ref = new TripItinerary();
        ref.setId(itineraryId);
        return ref;
    }

    private void checkAccess(Trip trip, UUID userId) {
        if (!trip.getCreator().getId().equals(userId)
                && !participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(trip.getId(), userId)) {
            throw new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED);
        }
    }

    private ItineraryActivity applyRequest(ItineraryActivity a, ActivityRequest req, boolean creating) {
        if (creating || req.title() != null) a.setTitle(req.title());
        if (creating || req.description() != null) a.setDescription(req.description());
        if (creating || req.location() != null) a.setLocation(req.location());
        if (req.latitude() != null) a.setLatitude(req.latitude());
        if (req.longitude() != null) a.setLongitude(req.longitude());
        if (creating || req.startTime() != null) a.setStartTime(req.startTime());
        if (creating || req.endTime() != null) a.setEndTime(req.endTime());
        if (creating || req.estimatedCostMinor() != null) a.setEstimatedCostMinor(req.estimatedCostMinor());
        if (creating || req.category() != null) a.setCategory(req.category());
        if (req.priority() != null) a.setPriority(req.priority());
        if (req.isFlexible() != null) a.setFlexible(req.isFlexible());
        return a;
    }

    private ActivityStatus derivedStatus(UUID activityId) {
        Map<ActivityStatus, Integer> precedence = Map.of(ActivityStatus.COMPLETED, 4,
                ActivityStatus.SKIPPED, 3, ActivityStatus.DELAYED, 2, ActivityStatus.IN_PROGRESS, 1, ActivityStatus.PLANNED, 0);
        ActivityStatus result = ActivityStatus.PLANNED;
        for (ActivityProgress p : progressRepository.findByActivityIdIn(List.of(activityId))) {
            if (precedence.get(p.getStatus()) > precedence.get(result)) result = p.getStatus();
        }
        return result;
    }

    private String myStatus(UUID activityId, UUID userId) {
        return progressRepository.findByActivityIdAndUserId(activityId, userId)
                .map(p -> p.getStatus().name()).orElse(ActivityStatus.PLANNED.name());
    }

    private ItineraryView toView(TripItinerary it) {
        List<DayView> days = new ArrayList<>();
        for (ItineraryDay d : dayRepository.findByItineraryIdOrderByDayNumberAsc(it.getId())) {
            days.add(toDayView(d, null, null));
        }
        return new ItineraryView(it.getId(), it.getTrip() != null ? it.getTrip().getId() : null,
                it.getTitle(), it.getDescription(), it.isActive(), it.getAiGenerated(), it.getVersion(), days);
    }

    private DayView toDayView(ItineraryDay d, Void unused, UUID userId) {
        List<ActivityView> acts = new ArrayList<>();
        for (ItineraryActivity a : activityRepository.findByDayIdOrderByOrderIndexAsc(d.getId())) {
            acts.add(toActivityView(a, derivedStatus(a.getId()), userId != null ? myStatus(a.getId(), userId) : null));
        }
        return new DayView(d.getId(), d.getItinerary() != null ? d.getItinerary().getId() : null,
                d.getDayNumber(), d.getDate(), d.getNotes(), acts);
    }

    private ActivityView toActivityView(ItineraryActivity a, ActivityStatus derived, String mine) {
        return new ActivityView(a.getId(), a.getDay() != null ? a.getDay().getId() : null,
                a.getTitle(), a.getDescription(), a.getLocation(), a.getLatitude(), a.getLongitude(),
                a.getStartTime() != null ? a.getStartTime().toString() : null,
                a.getEndTime() != null ? a.getEndTime().toString() : null,
                a.getEstimatedCostMinor(), a.getCategory(), a.getPriority(), a.getOrderIndex(),
                a.isFlexible(), derived != null ? derived.name() : ActivityStatus.PLANNED.name(), mine);
    }
}
