package com.tripsync.analytics;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tripsync.ai.provider.AiProviderFactory;
import com.tripsync.ai.provider.ChatCompletionRequest;
import com.tripsync.ai.provider.ChatMessage;
import com.tripsync.common.ErrorCode;
import com.tripsync.common.TripSyncException;
import com.tripsync.expense.BeneficiaryType;
import com.tripsync.expense.Expense;
import com.tripsync.expense.ExpenseRepository;
import com.tripsync.family.Family;
import com.tripsync.family.FamilyMember;
import com.tripsync.family.FamilyMemberRepository;
import com.tripsync.family.FamilyRepository;
import com.tripsync.settlement.Payment;
import com.tripsync.settlement.PaymentRepository;
import com.tripsync.settlement.PaymentStatus;
import com.tripsync.settlement.SettlementRepository;
import com.tripsync.trip.Trip;
import com.tripsync.trip.TripParticipant;
import com.tripsync.trip.TripParticipantRepository;
import com.tripsync.trip.TripRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class AnalyticsService {

    private final TripRepository tripRepository;
    private final TripParticipantRepository participantRepository;
    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final ExpenseRepository expenseRepository;
    private final SettlementRepository settlementRepository;
    private final PaymentRepository paymentRepository;
    private final AiProviderFactory aiProviderFactory;
    private final ObjectMapper objectMapper;

    public record CategoryItem(UUID categoryId, String categoryName, String name, long amountMinor,
                               double percentage, long expenseCount) {}

    public record FamilyItem(UUID familyId, String familyName, String name, long amountMinor,
                             double percentage, long memberCount) {}

    public record ParticipantItem(UUID userId, String userName, String name, long totalPaidMinor,
                                  long totalShareMinor, long balanceMinor, long expenseCount) {}

    public record DailyItem(String date, long amountMinor, long expenseCount) {}

    public record Overview(UUID tripId, long totalSpentMinor, Long budgetMinor, Integer budgetUsedPercentage,
                           Long remainingMinor, long expenseCount,
                           List<CategoryItem> byCategory, List<FamilyItem> byFamily,
                           List<ParticipantItem> byParticipant, List<DailyItem> dailySpending,
                           Map<String, Object> plannedVsActual, Map<String, Object> settlement) {}

    public record PostTripReport(String title, String summary, List<String> highlights,
                                 List<String> recommendations, OffsetDateTime generatedAt) {}

    public Overview getOverview(UUID tripId, UUID userId) {
        Trip trip = requireTrip(tripId, userId);
        List<Expense> expenses = expenseRepository.findConfirmedByTripId(tripId);
        long total = expenses.stream().mapToLong(e -> e.getAmountMinor() != null ? e.getAmountMinor() : 0L).sum();
        Long budget = trip.getEstimatedBudgetMinor();
        Integer usedPct = (budget != null && budget > 0) ? (int) Math.min(100, total * 100 / budget) : null;

        // byCategory
        Map<UUID, long[]> catAgg = new LinkedHashMap<>();
        Map<UUID, String> catNames = new HashMap<>();
        for (Expense e : expenses) {
            UUID cid = e.getCategory() != null ? e.getCategory().getId() : null;
            catNames.put(cid, e.getCategory() != null ? e.getCategory().getName() : "Uncategorized");
            long[] agg = catAgg.computeIfAbsent(cid, k -> new long[2]);
            agg[0] += e.getAmountMinor() != null ? e.getAmountMinor() : 0L;
            agg[1]++;
        }
        List<CategoryItem> byCategory = catAgg.entrySet().stream()
                .map(en -> new CategoryItem(en.getKey(), catNames.get(en.getKey()), catNames.get(en.getKey()),
                        en.getValue()[0], total > 0 ? en.getValue()[0] * 100.0 / total : 0.0, en.getValue()[1]))
                .sorted(Comparator.comparingLong(CategoryItem::amountMinor).reversed())
                .toList();

        // participant -> family map
        List<Family> families = familyRepository.findByTripId(tripId);
        Map<UUID, Family> userFamily = new HashMap<>();
        Map<UUID, Long> familyMembers = new HashMap<>();
        for (Family f : families) {
            List<FamilyMember> ms = familyMemberRepository.findByFamilyId(f.getId());
            familyMembers.put(f.getId(), (long) ms.size());
            for (FamilyMember m : ms) userFamily.put(m.getUser().getId(), f);
        }

        // byFamily from splits
        Map<UUID, Long> famAgg = new LinkedHashMap<>();
        Map<UUID, String> famNames = new HashMap<>();
        families.forEach(f -> famNames.put(f.getId(), f.getName()));
        for (Expense e : expenses) {
            if (e.getSplits() == null) continue;
            for (var s : e.getSplits()) {
                if (s.getAmountMinor() == null) continue;
                if (s.getBeneficiaryType() == BeneficiaryType.FAMILY) {
                    famAgg.merge(s.getBeneficiaryId(), s.getAmountMinor(), Long::sum);
                } else if (s.getBeneficiaryType() == BeneficiaryType.USER) {
                    Family f = userFamily.get(s.getBeneficiaryId());
                    if (f != null) famAgg.merge(f.getId(), s.getAmountMinor(), Long::sum);
                }
            }
        }
        List<FamilyItem> byFamily = famAgg.entrySet().stream()
                .map(en -> new FamilyItem(en.getKey(), famNames.get(en.getKey()), famNames.get(en.getKey()),
                        en.getValue(), total > 0 ? en.getValue() * 100.0 / total : 0.0,
                        familyMembers.getOrDefault(en.getKey(), 0L)))
                .sorted(Comparator.comparingLong(FamilyItem::amountMinor).reversed())
                .toList();

        // byParticipant
        List<TripParticipant> participants = participantRepository.findActiveByTripId(tripId);
        List<ParticipantItem> byParticipant = new ArrayList<>();
        for (TripParticipant p : participants) {
            UUID uid = p.getUser().getId();
            long paid = expenses.stream().filter(e -> e.getPaidBy() != null && uid.equals(e.getPaidBy().getId()))
                    .mapToLong(e -> e.getAmountMinor() != null ? e.getAmountMinor() : 0L).sum();
            long cnt = expenses.stream().filter(e -> e.getPaidBy() != null && uid.equals(e.getPaidBy().getId())).count();
            long share = expenses.stream().flatMap(e -> e.getSplits() != null ? e.getSplits().stream() : java.util.stream.Stream.empty())
                    .filter(s -> s.getBeneficiaryType() == BeneficiaryType.USER && uid.equals(s.getBeneficiaryId()))
                    .mapToLong(s -> s.getAmountMinor() != null ? s.getAmountMinor() : 0L).sum();
            byParticipant.add(new ParticipantItem(uid, p.getUser().getFullName(), p.getUser().getFullName(),
                    paid, share, paid - share, cnt));
        }

        // daily spending
        Map<LocalDate, long[]> daily = new TreeMap<>();
        for (Expense e : expenses) {
            if (e.getExpenseDate() == null) continue;
            LocalDate d = e.getExpenseDate().toLocalDate();
            long[] agg = daily.computeIfAbsent(d, k -> new long[2]);
            agg[0] += e.getAmountMinor() != null ? e.getAmountMinor() : 0L;
            agg[1]++;
        }
        List<DailyItem> dailySpending = daily.entrySet().stream()
                .map(en -> new DailyItem(en.getKey().toString(), en.getValue()[0], en.getValue()[1])).toList();

        Map<String, Object> plannedVsActual = new LinkedHashMap<>();
        plannedVsActual.put("estimatedBudgetMinor", budget);
        plannedVsActual.put("totalSpentMinor", total);
        plannedVsActual.put("varianceMinor", budget != null ? budget - total : null);

        long settledTotal = paymentRepository.findByTripId(tripId).stream()
                .filter(p -> p.getStatus() == PaymentStatus.CONFIRMED)
                .mapToLong(p -> p.getAmountMinor() != null ? p.getAmountMinor() : 0L).sum();
        Map<String, Object> settlement = new LinkedHashMap<>();
        settlement.put("totalSettledMinor", settledTotal);
        settlement.put("settlementCount", settlementRepository.findByTripId(tripId).size());

        return new Overview(tripId, total, budget, usedPct, budget != null ? budget - total : null,
                expenses.size(), byCategory, byFamily, byParticipant, dailySpending, plannedVsActual, settlement);
    }

    public String exportCsv(UUID tripId, UUID userId) {
        requireTrip(tripId, userId);
        List<Expense> expenses = expenseRepository.findConfirmedByTripId(tripId);
        StringBuilder sb = new StringBuilder();
        sb.append("Date,Title,Category,PaidBy,Amount,SplitMethod\n");
        for (Expense e : expenses) {
            String date = e.getExpenseDate() != null
                    ? e.getExpenseDate().format(DateTimeFormatter.ISO_LOCAL_DATE)
                    : "";
            long amount = e.getAmountMinor() != null ? e.getAmountMinor() : 0L;
            String splitMethod = e.getSplitMethod() != null ? e.getSplitMethod().name() : "";
            sb.append(csv(date)).append(',')
                    .append(csv(e.getTitle())).append(',')
                    .append(csv(e.getCategory() != null ? e.getCategory().getName() : "Uncategorized")).append(',')
                    .append(csv(e.getPaidBy() != null ? e.getPaidBy().getFullName() : "")).append(',')
                    .append(amount).append(',')
                    .append(csv(splitMethod)).append('\n');
        }
        return sb.toString();
    }

    public byte[] exportPdf(UUID tripId, UUID userId) {
        Trip trip = requireTrip(tripId, userId);
        Overview ov = getOverview(tripId, userId);
        List<String> lines = new ArrayList<>();
        lines.add("TripSync Trip Report");
        lines.add("Trip: " + trip.getTitle());
        lines.add("Destination: " + trip.getDestination());
        lines.add("Total spent (minor units): " + ov.totalSpentMinor() + " " + (trip.getCurrency() != null ? trip.getCurrency() : ""));
        lines.add("Budget (minor units): " + ov.budgetMinor());
        lines.add("Expenses: " + ov.expenseCount());
        lines.add("");
        lines.add("By category:");
        for (CategoryItem c : ov.byCategory()) {
            lines.add("  " + c.categoryName() + ": " + c.amountMinor() + " (" + String.format("%.1f", c.percentage()) + "%)");
        }
        lines.add("");
        lines.add("Top expenses (up to 35):");
        List<Expense> expenses = expenseRepository.findConfirmedByTripId(tripId);
        int shown = 0;
        for (Expense e : expenses) {
            if (shown++ >= 35) { lines.add("  ... (truncated)"); break; }
            lines.add("  " + (e.getExpenseDate() != null ? e.getExpenseDate().toLocalDate() : "") + " "
                    + truncate(e.getTitle(), 40) + " - " + e.getAmountMinor() + " " + e.getCurrency());
        }
        return buildPdf(lines);
    }

    public PostTripReport postTripReport(UUID tripId, UUID userId) {
        Trip trip = requireTrip(tripId, userId);
        Overview ov = getOverview(tripId, userId);
        String facts;
        try {
            facts = objectMapper.writeValueAsString(ov);
        } catch (Exception e) {
            facts = "totalSpentMinor=" + ov.totalSpentMinor() + ", expenseCount=" + ov.expenseCount();
        }
        String prompt = "Write a post-trip report for trip \"" + trip.getTitle() + "\" to " + trip.getDestination()
                + " using ONLY these authoritative figures (do not invent numbers): " + facts
                + ". Output ONLY JSON: {\"title\": string, \"summary\": string, \"highlights\": [strings], \"recommendations\": [strings]}.";
        try {
            var provider = aiProviderFactory.getDefaultProvider();
            var response = provider.chatCompletion(new ChatCompletionRequest(
                    List.of(new ChatMessage("system", "You write concise trip reports from data. Output ONLY valid JSON.", null, null, null),
                            new ChatMessage("user", prompt, null, null, null)),
                    null, 0.5, 1200, 1.0, null, null));
            String content = response.choices().get(0).message().content();
            String s = content.trim().replaceFirst("^```json", "").replaceFirst("^```", "").replaceFirst("```$", "").trim();
            JsonNode node = objectMapper.readTree(s);
            return new PostTripReport(
                    node.hasNonNull("title") ? node.get("title").asText() : "Trip Report",
                    node.hasNonNull("summary") ? node.get("summary").asText() : "",
                    toStringList(node.get("highlights")),
                    toStringList(node.get("recommendations")),
                    OffsetDateTime.now());
        } catch (Exception e) {
            log.warn("AI post-trip report unavailable, using data-derived report: {}", e.getMessage());
            List<String> highlights = new ArrayList<>();
            ov.byCategory().stream().limit(3).forEach(c ->
                    highlights.add(c.categoryName() + " accounted for " + c.amountMinor() + " minor units ("
                            + String.format("%.1f", c.percentage()) + "% of spend)."));
            highlights.add(ov.expenseCount() + " expenses recorded totalling " + ov.totalSpentMinor() + " minor units.");
            List<String> recs = new ArrayList<>();
            if (ov.remainingMinor() != null && ov.remainingMinor() < 0) {
                recs.add("The trip exceeded its estimated budget by " + (-ov.remainingMinor()) + " minor units; consider a contingency buffer next time.");
            } else if (ov.budgetMinor() != null) {
                recs.add("Budget utilization was " + ov.budgetUsedPercentage() + "%; estimates were broadly accurate.");
            }
            if (!ov.byCategory().isEmpty()) {
                recs.add("Review the top category (" + ov.byCategory().get(0).categoryName() + ") for savings on future trips.");
            }
            return new PostTripReport(trip.getTitle() + " - Post-trip Report",
                    "Trip to " + trip.getDestination() + " recorded " + ov.expenseCount() + " expenses totalling "
                            + ov.totalSpentMinor() + " minor units.",
                    highlights, recs, OffsetDateTime.now());
        }
    }

    private List<String> toStringList(JsonNode node) {
        List<String> out = new ArrayList<>();
        if (node != null && node.isArray()) {
            for (JsonNode n : node) out.add(n.asText());
        }
        return out;
    }

    private Trip requireTrip(UUID tripId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        if (!trip.getCreator().getId().equals(userId)
                && !participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(tripId, userId)) {
            throw new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED);
        }
        return trip;
    }

    private String csv(Object v) {
        if (v == null) return "";
        String s = String.valueOf(v).replace("\"", "\"\"");
        return "\"" + s + "\"";
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() > max ? s.substring(0, max - 3) + "..." : s;
    }

    private byte[] buildPdf(List<String> lines) {
        StringBuilder content = new StringBuilder();
        content.append("BT /F1 14 Tf 50 770 Td 16 TL\n");
        boolean first = true;
        for (String line : lines) {
            String esc = line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
                    .replaceAll("[^\\x20-\\x7E]", "?");
            if (!first) content.append("T* ");
            first = false;
            content.append("(").append(esc).append(") Tj\n");
        }
        content.append("ET\n");
        String contentStr = content.toString();

        List<String> objects = new ArrayList<>();
        objects.add("<< /Type /Catalog /Pages 2 0 R >>");
        objects.add("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
        objects.add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>");
        objects.add("<< /Length " + contentStr.getBytes(StandardCharsets.UTF_8).length + " >>\nstream\n" + contentStr + "\nendstream");
        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

        StringBuilder pdf = new StringBuilder();
        pdf.append("%PDF-1.4\n");
        long[] offsets = new long[objects.size() + 1];
        for (int i = 0; i < objects.size(); i++) {
            offsets[i + 1] = pdf.toString().getBytes(StandardCharsets.UTF_8).length;
            pdf.append(i + 1).append(" 0 obj\n").append(objects.get(i)).append("\nendobj\n");
        }
        long xrefPos = pdf.toString().getBytes(StandardCharsets.UTF_8).length;
        pdf.append("xref\n0 ").append(objects.size() + 1).append("\n");
        pdf.append("0000000000 65535 f \n");
        for (int i = 1; i <= objects.size(); i++) {
            pdf.append(String.format("%010d 00000 n \n", offsets[i]));
        }
        pdf.append("trailer\n<< /Size ").append(objects.size() + 1).append(" /Root 1 0 R >>\nstartxref\n")
                .append(xrefPos).append("\n%%EOF\n");
        return pdf.toString().getBytes(StandardCharsets.UTF_8);
    }
}
