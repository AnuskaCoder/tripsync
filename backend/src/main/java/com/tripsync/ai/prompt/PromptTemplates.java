package com.tripsync.ai.prompt;

import com.tripsync.expense.Expense;
import com.tripsync.expense.ExpenseCategory;
import com.tripsync.family.Family;
import com.tripsync.trip.Trip;
import com.tripsync.trip.TripParticipant;
import com.tripsync.trip.TripItinerary;
import com.tripsync.trip.ItineraryDay;
import com.tripsync.trip.ItineraryActivity;
import com.tripsync.user.User;
import com.tripsync.ai.TripPreferences;
import com.tripsync.ai.AiRecommendation;
import com.tripsync.ai.RecommendationStatus;

import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public final class PromptTemplates {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    private static final DateTimeFormatter DATETIME_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private PromptTemplates() {}

    // ============================================
    // ITINERARY GENERATION
    // ============================================
    
    public static String buildItineraryGenerationPrompt(
            Trip trip,
            List<TripParticipant> participants,
            List<Family> families,
            TripPreferences preferences,
            String existingItineraryJson
    ) {
        StringBuilder sb = new StringBuilder();
        
        sb.append("You are an expert travel planner creating a detailed trip itinerary.\n\n");
        
        sb.append("TRIP DETAILS:\n");
        sb.append("- Title: ").append(trip.getTitle()).append("\n");
        sb.append("- Destination: ").append(trip.getDestination()).append("\n");
        sb.append("- Dates: ").append(trip.getStartDate()).append(" to ").append(trip.getEndDate()).append("\n");
        sb.append("- Duration: ").append(calculateDays(trip)).append(" days\n");
        sb.append("- Currency: ").append(trip.getCurrency()).append("\n");
        sb.append("- Budget: ").append(trip.getEstimatedBudgetMinor() != null ? formatMoney(trip.getEstimatedBudgetMinor(), trip.getCurrency()) : "Not specified").append("\n");
        sb.append("- Timezone: ").append(trip.getTimezone()).append("\n\n");

        sb.append("PARTICIPANTS (").append(participants.size()).append("):\n");
        for (TripParticipant p : participants) {
            if (p.isActive()) {
                sb.append("- ").append(p.getUser().getFullName())
                  .append(" (").append(p.getRole()).append(")");
                if (p.getUser().getPhone() != null) sb.append(" - Phone: ").append(p.getUser().getPhone());
                sb.append("\n");
            }
        }
        sb.append("\n");

        if (!families.isEmpty()) {
            sb.append("FAMILIES:\n");
            for (Family f : families) {
                sb.append("- ").append(f.getName()).append(" (").append(f.getMembers().size()).append(" members)\n");
                for (var m : f.getMembers()) {
                    sb.append("  * ").append(m.getUser().getFullName())
                      .append(m.getRelation() != null ? " (" + m.getRelation() + ")" : "")
                      .append(m.isAdult() ? "" : " [child]")
                      .append("\n");
                }
            }
            sb.append("\n");
        }

        if (preferences != null && preferences.getPreferencesJson() != null) {
            sb.append("USER PREFERENCES:\n").append(preferences.getPreferencesJson()).append("\n\n");
        }

        if (existingItineraryJson != null && !existingItineraryJson.isBlank()) {
            sb.append("EXISTING ITINERARY (modify/extend this):\n").append(existingItineraryJson).append("\n\n");
        }

        sb.append("REQUIREMENTS:\n");
        sb.append("1. Create a day-by-day itinerary for the full trip duration\n");
        sb.append("2. Include 2-4 activities per day with specific times\n");
        sb.append("3. Consider travel time between activities\n");
        sb.append("4. Balance activity types (sightseeing, food, relaxation, adventure)\n");
        sb.append("5. Include estimated costs in ").append(trip.getCurrency()).append(" (minor units)\n");
        sb.append("6. Mark activities as flexible or fixed\n");
        sb.append("7. Consider group dynamics (families, children, preferences)\n");
        sb.append("8. Add practical notes (booking requirements, dress codes, etc.)\n\n");

        sb.append("OUTPUT FORMAT (JSON):\n");
        sb.append("{\n");
        sb.append("  \"title\": \"Trip itinerary title\",\n");
        sb.append("  \"description\": \"Overall description\",\n");
        sb.append("  \"days\": [\n");
        sb.append("    {\n");
        sb.append("      \"dayNumber\": 1,\n");
        sb.append("      \"date\": \"YYYY-MM-DD\",\n");
        sb.append("      \"notes\": \"Day overview\",\n");
        sb.append("      \"activities\": [\n");
        sb.append("        {\n");
        sb.append("          \"title\": \"Activity name\",\n");
        sb.append("          \"description\": \"Details\",\n");
        sb.append("          \"location\": \"Place name\",\n");
        sb.append("          \"latitude\": 12.345,\n");
        sb.append("          \"longitude\": 67.890,\n");
        sb.append("          \"startTime\": \"HH:MM\",\n");
        sb.append("          \"endTime\": \"HH:MM\",\n");
        sb.append("          \"estimatedCostMinor\": 100000,\n");
        sb.append("          \"category\": \"sightseeing|food|transport|accommodation|activity|shopping|other\",\n");
        sb.append("          \"priority\": 1,\n");
        sb.append("          \"orderIndex\": 0,\n");
        sb.append("          \"isFlexible\": true\n");
        sb.append("        }\n");
        sb.append("      ]\n");
        sb.append("    }\n");
        sb.append("  ]\n");
        sb.append("}\n");

        return sb.toString();
    }

    // ============================================
    // EXPENSE CATEGORIZATION
    // ============================================
    
    public static String buildExpenseCategorizationPrompt(
            String expenseTitle,
            String description,
            Long amountMinor,
            String currency,
            List<ExpenseCategory> categories
    ) {
        StringBuilder sb = new StringBuilder();
        
        sb.append("You are an expense categorization assistant.\n\n");
        sb.append("EXPENSE TO CATEGORIZE:\n");
        sb.append("- Title: ").append(expenseTitle).append("\n");
        sb.append("- Description: ").append(description != null ? description : "N/A").append("\n");
        sb.append("- Amount: ").append(formatMoney(amountMinor, currency)).append("\n\n");
        
        sb.append("AVAILABLE CATEGORIES:\n");
        for (ExpenseCategory cat : categories) {
            sb.append("- ").append(cat.getName())
              .append(cat.getIcon() != null ? " [" + cat.getIcon() + "]" : "")
              .append("\n");
        }
        sb.append("\n");
        
        sb.append("Return ONLY the category name that best matches this expense.\n");
        sb.append("If no category fits well, return \"Other\".\n");
        
        return sb.toString();
    }

    // ============================================
    // RECOMMENDATION GENERATION
    // ============================================
    
    public static String buildRecommendationPrompt(
            Trip trip,
            List<Expense> expenses,
            List<TripParticipant> participants,
            List<Family> families,
            TripItinerary itinerary,
            List<AiRecommendation> existingRecommendations
    ) {
        StringBuilder sb = new StringBuilder();
        
        sb.append("You are a travel optimization AI analyzing a trip for smart recommendations.\n\n");
        
        sb.append("TRIP CONTEXT:\n");
        sb.append("- ").append(trip.getTitle()).append(" in ").append(trip.getDestination()).append("\n");
        sb.append("- ").append(calculateDays(trip)).append(" days, ").append(participants.size()).append(" participants\n");
        sb.append("- Total expenses: ").append(formatMoney(
                expenses.stream().mapToLong(Expense::getAmountMinor).sum(), trip.getCurrency())).append("\n\n");
        
        sb.append("EXPENSE BREAKDOWN:\n");
        Map<String, Long> byCategory = expenses.stream()
                .filter(e -> e.getCategory() != null)
                .collect(Collectors.groupingBy(
                        e -> e.getCategory().getName(),
                        Collectors.summingLong(Expense::getAmountMinor)
                ));
        byCategory.forEach((cat, amt) -> 
            sb.append("- ").append(cat).append(": ").append(formatMoney(amt, trip.getCurrency())).append("\n"));
        sb.append("\n");
        
        sb.append("PARTICIPANT BALANCES:\n");
        for (TripParticipant p : participants) {
            if (p.isActive()) {
                long paid = expenses.stream()
                        .filter(e -> e.getPaidBy().getId().equals(p.getUser().getId()))
                        .mapToLong(Expense::getAmountMinor)
                        .sum();
                sb.append("- ").append(p.getUser().getFullName()).append(": Paid ").append(formatMoney(paid, trip.getCurrency())).append("\n");
            }
        }
        sb.append("\n");
        
        if (existingRecommendations != null && !existingRecommendations.isEmpty()) {
            sb.append("EXISTING RECOMMENDATIONS (don't duplicate):\n");
            for (AiRecommendation r : existingRecommendations) {
                if (r.getStatus() == RecommendationStatus.ACTIVE || r.getStatus() == RecommendationStatus.APPLIED) {
                    sb.append("- [").append(r.getType()).append("] ").append(r.getTitle()).append("\n");
                }
            }
            sb.append("\n");
        }
        
        sb.append("GENERATE RECOMMENDATIONS OF THESE TYPES:\n");
        sb.append("1. SAVINGS - Cost reduction opportunities\n");
        sb.append("2. OPTIMIZATION - Better scheduling, routing, or resource allocation\n");
        sb.append("3. EXPERIENCE - Activity, dining, or local experience suggestions\n");
        sb.append("4. REMINDER - Upcoming bookings, deadlines, or preparations\n\n");
        
        sb.append("OUTPUT FORMAT (JSON array):\n");
        sb.append("[\n");
        sb.append("  {\n");
        sb.append("    \"type\": \"SAVINGS|OPTIMIZATION|EXPERIENCE|REMINDER\",\n");
        sb.append("    \"title\": \"Short title\",\n");
        sb.append("    \"description\": \"Detailed explanation with actionable steps\",\n");
        sb.append("    \"impactEstimateMinor\": 50000,\n");
        sb.append("    \"detailsJson\": {}\n");
        sb.append("  }\n");
        sb.append("]\n");
        
        return sb.toString();
    }

    // ============================================
    // CHAT CONTEXT BUILDER
    // ============================================
    
    public static String buildChatContext(
            Trip trip,
            List<TripParticipant> participants,
            List<Expense> recentExpenses,
            TripItinerary activeItinerary
    ) {
        StringBuilder sb = new StringBuilder();
        
        sb.append("You are TripSync AI Copilot, helping users with their trip \"").append(trip.getTitle()).append("\".\n\n");
        
        sb.append("CURRENT TRIP STATE:\n");
        sb.append("- Destination: ").append(trip.getDestination()).append("\n");
        sb.append("- Dates: ").append(trip.getStartDate()).append(" to ").append(trip.getEndDate()).append("\n");
        sb.append("- Status: ").append(trip.getStatus()).append("\n");
        sb.append("- Participants: ").append(participants.size()).append(" people\n");
        sb.append("- Currency: ").append(trip.getCurrency()).append("\n\n");
        
        if (!recentExpenses.isEmpty()) {
            sb.append("RECENT EXPENSES:\n");
            for (Expense e : recentExpenses.stream().limit(5).toList()) {
                sb.append("- ").append(e.getTitle())
                  .append(": ").append(formatMoney(e.getAmountMinor(), e.getCurrency()))
                  .append(" (").append(e.getCategory() != null ? e.getCategory().getName() : "Uncategorized").append(")")
                  .append(" - Paid by ").append(e.getPaidBy().getFullName()).append("\n");
            }
            sb.append("\n");
        }
        
        if (activeItinerary != null) {
            sb.append("ACTIVE ITINERARY: ").append(activeItinerary.getTitle()).append("\n");
            if (activeItinerary.getDays() != null) {
                for (ItineraryDay day : activeItinerary.getDays().stream().limit(3).toList()) {
                    sb.append("  Day ").append(day.getDayNumber()).append(" (").append(day.getDate()).append("):\n");
                    if (day.getActivities() != null) {
                        for (ItineraryActivity act : day.getActivities().stream().limit(3).toList()) {
                            sb.append("    - ").append(act.getTitle())
                              .append(act.getStartTime() != null ? " at " + act.getStartTime() : "")
                              .append(act.getLocation() != null ? " @ " + act.getLocation() : "")
                              .append("\n");
                        }
                    }
                }
            }
            sb.append("\n");
        }
        
        sb.append("YOU CAN HELP WITH:\n");
        sb.append("- Creating/modifying itineraries\n");
        sb.append("- Expense tracking and categorization\n");
        sb.append("- Budget optimization and settlement suggestions\n");
        sb.append("- Activity recommendations\n");
        sb.append("- Travel tips and local information\n");
        sb.append("- Answering questions about the trip\n\n");
        
        sb.append("Keep responses helpful, concise, and actionable.\n");
        
        return sb.toString();
    }

    // ============================================
    // HELPER METHODS
    // ============================================
    
    private static long calculateDays(Trip trip) {
        return java.time.temporal.ChronoUnit.DAYS.between(trip.getStartDate(), trip.getEndDate()) + 1;
    }
    
    private static String formatMoney(Long amountMinor, String currency) {
        if (amountMinor == null) return "0";
        double amount = amountMinor / 100.0;
        return String.format("%.2f %s", amount, currency);
    }
}