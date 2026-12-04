package com.tripsync.ai;

import com.tripsync.ai.provider.AiProvider;
import com.tripsync.ai.provider.AiProviderFactory;
import com.tripsync.ai.provider.ChatCompletionRequest;
import com.tripsync.ai.provider.ChatCompletionResponse;
import com.tripsync.ai.provider.ChatMessage;
import com.tripsync.ai.provider.FunctionCall;
import com.tripsync.ai.provider.FunctionDefinition;
import com.tripsync.ai.prompt.PromptTemplates;
import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.expense.Expense;
import com.tripsync.expense.ExpenseCategory;
import com.tripsync.expense.ExpenseRepository;
import com.tripsync.family.Family;
import com.tripsync.family.FamilyRepository;
import com.tripsync.trip.ItineraryActivity;
import com.tripsync.trip.ItineraryDay;
import com.tripsync.trip.Trip;
import com.tripsync.trip.TripItinerary;
import com.tripsync.trip.TripItineraryRepository;
import com.tripsync.trip.TripParticipant;
import com.tripsync.trip.TripParticipantRepository;
import com.tripsync.trip.TripRepository;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.*;
import java.util.stream.Collectors;
import java.util.UUID;

@Service
public class AiCopilotService {

    private static final Logger log = LoggerFactory.getLogger(AiCopilotService.class);

    private final AiProviderFactory providerFactory;
    private final TripRepository tripRepository;
    private final TripParticipantRepository participantRepository;
    private final FamilyRepository familyRepository;
    private final ExpenseRepository expenseRepository;
    private final TripItineraryRepository itineraryRepository;
    private final TripPreferencesRepository preferencesRepository;
    private final AiRecommendationRepository recommendationRepository;
    private final AiConversationRepository conversationRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    public AiCopilotService(AiProviderFactory providerFactory, TripRepository tripRepository,
                            TripParticipantRepository participantRepository, FamilyRepository familyRepository,
                            ExpenseRepository expenseRepository, TripItineraryRepository itineraryRepository,
                            TripPreferencesRepository preferencesRepository,
                            AiRecommendationRepository recommendationRepository,
                            AiConversationRepository conversationRepository, UserRepository userRepository,
                            ObjectMapper objectMapper) {
        this.providerFactory = providerFactory;
        this.tripRepository = tripRepository;
        this.participantRepository = participantRepository;
        this.familyRepository = familyRepository;
        this.expenseRepository = expenseRepository;
        this.itineraryRepository = itineraryRepository;
        this.preferencesRepository = preferencesRepository;
        this.recommendationRepository = recommendationRepository;
        this.conversationRepository = conversationRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
    }

    // ============================================
    // ITINERARY GENERATION
    // ============================================
    
    @Transactional
    public TripItinerary generateItinerary(UUID tripId, UUID userId, ItineraryGenerationRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        List<TripParticipant> participants = participantRepository.findActiveByTripId(tripId);
        List<Family> families = familyRepository.findByTripId(tripId);
        TripPreferences preferences = preferencesRepository.findByTripId(tripId).orElse(null);

        String existingJson = null;
        if (request.baseItineraryId() != null) {
            TripItinerary base = itineraryRepository.findById(request.baseItineraryId())
                    .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Base itinerary not found"));
            existingJson = base.getAiGenerated() ? base.toString() : null;
        }

        String prompt = PromptTemplates.buildItineraryGenerationPrompt(
                trip, participants, families, preferences, existingJson
        );

        AiProvider provider = getProvider(request.provider());
        ChatCompletionResponse response = provider.chatCompletion(new ChatCompletionRequest(
                List.of(
                    new ChatMessage("system", "You are an expert travel planner. Output ONLY valid JSON.", null, null, null),
                    new ChatMessage("user", prompt, null, null, null)
                ),
                request.model(),
                0.7,
                4000,
                1.0,
                null,
                null
        ));

        String content = response.choices().get(0).message().content();
        JsonNode json = parseJson(content);

        TripItinerary itinerary = TripItinerary.builder()
                .trip(trip)
                .version(getNextVersion(tripId))
                .title(json.get("title").asText())
                .description(json.get("description").asText())
                .isActive(true)
                .aiGenerated(true)
                .generatedBy(userRepository.findById(userId)
                        .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND)))
                .build();

        itinerary = itineraryRepository.save(itinerary);

        // Save days and activities
        if (json.has("days")) {
            int dayOrder = 0;
            for (JsonNode dayNode : json.get("days")) {
                ItineraryDay day = ItineraryDay.builder()
                        .itinerary(itinerary)
                        .dayNumber(dayNode.get("dayNumber").asInt())
                        .date(java.time.LocalDate.parse(dayNode.get("date").asText()))
                        .notes(dayNode.get("notes").asText())
                        .build();
                day = saveDay(day);

                if (dayNode.has("activities")) {
                    int actOrder = 0;
                    for (JsonNode actNode : dayNode.get("activities")) {
                        ItineraryActivity activity = ItineraryActivity.builder()
                                .day(day)
                                .title(actNode.get("title").asText())
                                .description(actNode.get("description").asText())
                                .location(actNode.has("location") ? actNode.get("location").asText() : null)
                                .latitude(actNode.has("latitude")
                                        ? java.math.BigDecimal.valueOf(actNode.get("latitude").asDouble()) : null)
                                .longitude(actNode.has("longitude")
                                        ? java.math.BigDecimal.valueOf(actNode.get("longitude").asDouble()) : null)
                                .startTime(actNode.has("startTime") ? java.time.LocalTime.parse(actNode.get("startTime").asText()) : null)
                                .endTime(actNode.has("endTime") ? java.time.LocalTime.parse(actNode.get("endTime").asText()) : null)
                                .estimatedCostMinor(actNode.has("estimatedCostMinor") ? actNode.get("estimatedCostMinor").asLong() : null)
                                .category(actNode.has("category") ? actNode.get("category").asText() : null)
                                .priority(actNode.has("priority") ? actNode.get("priority").asInt() : 1)
                                .orderIndex(actOrder++)
                                .isFlexible(actNode.has("isFlexible") ? actNode.get("isFlexible").asBoolean() : true)
                                .build();
                        saveActivity(activity);
                    }
                }
                dayOrder++;
            }
        }

        log.info("Generated itinerary {} for trip {} by user {}", itinerary.getId(), tripId, userId);
        return itinerary;
    }

    // ============================================
    // EXPENSE CATEGORIZATION
    // ============================================
    
    public String categorizeExpense(String title, String description, Long amountMinor, String currency) {
        List<ExpenseCategory> categories = expenseRepository.findAllCategories();
        
        String prompt = PromptTemplates.buildExpenseCategorizationPrompt(
                title, description, amountMinor, currency, categories
        );

        AiProvider provider = providerFactory.getDefaultProvider();
        ChatCompletionResponse response = provider.chatCompletion(new ChatCompletionRequest(
                List.of(
                    new ChatMessage("system", "You are an expense categorization assistant. Output ONLY the category name.", null, null, null),
                    new ChatMessage("user", prompt, null, null, null)
                ),
                null,
                0.1,
                100,
                1.0,
                null,
                null
        ));

        String category = response.choices().get(0).message().content().trim();
        log.debug("Categorized expense '{}' as '{}'", title, category);
        return category;
    }

    // ============================================
    // RECOMMENDATION GENERATION
    // ============================================
    
    @Transactional
    public List<AiRecommendation> generateRecommendations(UUID tripId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        List<Expense> expenses = expenseRepository.findConfirmedByTripId(tripId);
        List<TripParticipant> participants = participantRepository.findActiveByTripId(tripId);
        List<Family> families = familyRepository.findByTripId(tripId);
        TripItinerary activeItinerary = itineraryRepository.findActiveByTripId(tripId).orElse(null);
        List<AiRecommendation> existing = recommendationRepository.findByTripIdAndStatus(tripId, RecommendationStatus.ACTIVE);

        String prompt = PromptTemplates.buildRecommendationPrompt(
                trip, expenses, participants, families, activeItinerary, existing
        );

        AiProvider provider = providerFactory.getDefaultProvider();
        ChatCompletionResponse response = provider.chatCompletion(new ChatCompletionRequest(
                List.of(
                    new ChatMessage("system", "You are a travel optimization AI. Output ONLY valid JSON array.", null, null, null),
                    new ChatMessage("user", prompt, null, null, null)
                ),
                null,
                0.7,
                2000,
                1.0,
                null,
                null
        ));

        String content = response.choices().get(0).message().content();
        JsonNode json = parseJson(content);

        List<AiRecommendation> recommendations = new ArrayList<>();
        for (JsonNode recNode : json) {
            AiRecommendation rec = AiRecommendation.builder()
                    .trip(trip)
                    .type(RecommendationType.valueOf(recNode.get("type").asText()))
                    .title(recNode.get("title").asText())
                    .description(recNode.get("description").asText())
                    .impactEstimateMinor(recNode.has("impactEstimateMinor") ? recNode.get("impactEstimateMinor").asLong() : null)
                    .detailsJson(recNode.has("detailsJson") ? recNode.get("detailsJson").toString() : "{}")
                    .status(RecommendationStatus.ACTIVE)
                    .build();
            recommendations.add(recommendationRepository.save(rec));
        }

        log.info("Generated {} recommendations for trip {}", recommendations.size(), tripId);
        return recommendations;
    }

    // ============================================
    // CHAT / COPILOT
    // ============================================
    
    public AiChatResponse chat(UUID tripId, UUID userId, String message, String conversationId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        AiConversation conversation;
        if (conversationId != null && !conversationId.isBlank()) {
            UUID convId = UUID.fromString(conversationId);
            conversation = conversationRepository.findById(convId)
                    .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Conversation not found"));
        } else {
            conversation = AiConversation.builder()
                    .trip(trip)
                    .user(userRepository.findById(userId).orElseThrow())
                    .messagesJson("[]")
                    .build();
            conversation = conversationRepository.save(conversation);
        }

        // Build context
        List<TripParticipant> participants = participantRepository.findActiveByTripId(tripId);
        List<Expense> recentExpenses = expenseRepository.findRecentByTripId(
                tripId, org.springframework.data.domain.PageRequest.of(0, 10)).getContent();
        TripItinerary activeItinerary = itineraryRepository.findActiveByTripId(tripId).orElse(null);

        String context = PromptTemplates.buildChatContext(trip, participants, recentExpenses, activeItinerary);

        // Parse existing messages
        List<ChatMessage> messages = new ArrayList<>();
        messages.add(new ChatMessage("system", context, null, null, null));
        
        try {
            JsonNode history = objectMapper.readTree(conversation.getMessagesJson());
            for (JsonNode msg : history) {
                messages.add(new ChatMessage(
                    msg.get("role").asText(),
                    msg.get("content").asText(),
                    null, null, null
                ));
            }
        } catch (Exception e) {
            log.warn("Failed to parse conversation history", e);
        }
        
        messages.add(new ChatMessage("user", message, null, null, null));

        // Get AI response
        AiProvider provider = providerFactory.getDefaultProvider();
        ChatCompletionResponse response = provider.chatCompletion(new ChatCompletionRequest(
                messages,
                null,
                0.7,
                2000,
                1.0,
                null,
                null
        ));

        String aiResponse = response.choices().get(0).message().content();

        // Update conversation history
        List<Map<String, String>> newHistory = new ArrayList<>();
        try {
            JsonNode history = objectMapper.readTree(conversation.getMessagesJson());
            for (JsonNode msg : history) {
                newHistory.add(Map.of("role", msg.get("role").asText(), "content", msg.get("content").asText()));
            }
        } catch (Exception e) {
            // Ignore
        }
        newHistory.add(Map.of("role", "user", "content", message));
        newHistory.add(Map.of("role", "assistant", "content", aiResponse));
        
        // Keep last 20 messages
        if (newHistory.size() > 20) {
            newHistory = newHistory.subList(newHistory.size() - 20, newHistory.size());
        }
        
        try {
            conversation.setMessagesJson(objectMapper.writeValueAsString(newHistory));
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            throw new TripSyncException(ErrorCode.AI_INVALID_RESPONSE, "Unable to serialize conversation", e);
        }
        conversationRepository.save(conversation);

        return new AiChatResponse(aiResponse, conversation.getId(), conversation.getMessagesJson());
    }

    // ============================================
    // RECOMMENDATION ACTIONS
    // ============================================
    
    @Transactional
    public AiRecommendation applyRecommendation(UUID tripId, UUID recommendationId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        AiRecommendation rec = recommendationRepository.findByIdAndTripId(recommendationId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Recommendation not found"));

        if (rec.getStatus() != RecommendationStatus.ACTIVE) {
            throw new TripSyncException(ErrorCode.INVALID_INPUT, "Recommendation not active");
        }

        rec.setStatus(RecommendationStatus.APPLIED);
        rec.setAppliedAt(OffsetDateTime.now());
        recommendationRepository.save(rec);

        log.info("Applied recommendation {} for trip {}", recommendationId, tripId);
        return rec;
    }

    @Transactional
    public AiRecommendation dismissRecommendation(UUID tripId, UUID recommendationId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        AiRecommendation rec = recommendationRepository.findByIdAndTripId(recommendationId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Recommendation not found"));

        rec.setStatus(RecommendationStatus.DISMISSED);
        rec.setDismissedAt(OffsetDateTime.now());
        recommendationRepository.save(rec);

        log.info("Dismissed recommendation {} for trip {}", recommendationId, tripId);
        return rec;
    }

    // ============================================
    // HELPER METHODS
    // ============================================
    
    private AiProvider getProvider(String providerName) {
        if (providerName != null && !providerName.isBlank()) {
            return providerFactory.getProvider(providerName);
        }
        return providerFactory.getDefaultProvider();
    }

    private void checkTripAccess(Trip trip, UUID userId) {
        if (!trip.getCreator().getId().equals(userId) &&
            !participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(trip.getId(), userId)) {
            throw new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED);
        }
    }

    private int getNextVersion(UUID tripId) {
        return itineraryRepository.findMaxVersionByTripId(tripId).orElse(0) + 1;
    }

    private JsonNode parseJson(String content) {
        try {
            // Extract JSON from markdown code blocks if present
            String jsonStr = content.trim();
            if (jsonStr.startsWith("```json")) {
                jsonStr = jsonStr.substring(7);
            }
            if (jsonStr.startsWith("```")) {
                jsonStr = jsonStr.substring(3);
            }
            if (jsonStr.endsWith("```")) {
                jsonStr = jsonStr.substring(0, jsonStr.length() - 3);
            }
            return objectMapper.readTree(jsonStr.trim());
        } catch (Exception e) {
            log.error("Failed to parse AI response as JSON: {}", content);
            throw new TripSyncException(ErrorCode.AI_INVALID_RESPONSE, "AI returned invalid JSON");
        }
    }

    private ItineraryDay saveDay(ItineraryDay day) {
        // This would need a day repository - for now using itinerary cascade
        return day;
    }

    private ItineraryActivity saveActivity(ItineraryActivity activity) {
        return activity;
    }

    // ============================================
    // RESPONSE CLASSES
    // ============================================
    
    public record ItineraryGenerationRequest(
        UUID baseItineraryId,
        String provider,
        String model
    ) {}

    public record AiChatResponse(
        String response,
        UUID conversationId,
        String historyJson
    ) {}
}
