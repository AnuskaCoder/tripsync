package com.tripsync.splitting;

import com.tripsync.expense.BeneficiaryType;
import com.tripsync.expense.ExpenseSplit;
import com.tripsync.expense.SplitMethod;
import com.tripsync.family.Family;
import com.tripsync.family.FamilyMember;
import com.tripsync.trip.ParticipantRole;
import com.tripsync.trip.TripParticipant;
import com.tripsync.user.User;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

@Component
public class SplitEngine {

    public SplitResult calculateSplits(
            long amountMinor,
            SplitMethod method,
            List<TripParticipant> participants,
            List<Family> families,
            List<ExpenseSplit> customSplits,
            UUID payerId,
            Set<UUID> excludedParticipantIds
    ) {
        return switch (method) {
            case EQUAL_INDIVIDUAL -> equalIndividualSplit(amountMinor, participants, payerId, excludedParticipantIds);
            case EQUAL_FAMILY -> equalFamilySplit(amountMinor, families, participants, payerId, excludedParticipantIds);
            case CUSTOM_INDIVIDUAL -> customIndividualSplit(amountMinor, customSplits, participants, payerId, excludedParticipantIds);
            case CUSTOM_FAMILY -> customFamilySplit(amountMinor, customSplits, families, participants, payerId, excludedParticipantIds);
            case PERCENTAGE -> percentageSplit(amountMinor, customSplits, participants, families, payerId, excludedParticipantIds);
            case WEIGHTED -> weightedSplit(amountMinor, customSplits, participants, families, payerId, excludedParticipantIds);
            case SELECTED_PARTICIPANTS -> selectedParticipantsSplit(amountMinor, customSplits, participants, payerId, excludedParticipantIds);
            case FAMILY_SIZE -> familySizeSplit(amountMinor, families, participants, payerId, excludedParticipantIds);
            case MIXED -> mixedSplit(amountMinor, customSplits, participants, families, payerId, excludedParticipantIds);
        };
    }

    // ============================================
    // 1. EQUAL INDIVIDUAL SPLIT
    // ============================================
    private static SplitResult equalIndividualSplit(
            long amountMinor,
            List<TripParticipant> participants,
            UUID payerId,
            Set<UUID> excludedParticipantIds
    ) {
        List<TripParticipant> beneficiaries = participants.stream()
                .filter(p -> p.isActive() && !excludedParticipantIds.contains(p.getUser().getId()))
                .toList();

        if (beneficiaries.isEmpty()) {
            throw new SplitValidationException("No eligible beneficiaries for equal split");
        }

        int count = beneficiaries.size();
        long baseAmount = amountMinor / count;
        long remainder = amountMinor % count;

        List<ExpenseSplit> splits = new ArrayList<>();
        for (int i = 0; i < beneficiaries.size(); i++) {
            TripParticipant p = beneficiaries.get(i);
            long amount = baseAmount + (i < remainder ? 1 : 0);
            boolean isPayer = p.getUser().getId().equals(payerId);

            splits.add(ExpenseSplit.builder()
                    .beneficiaryType(BeneficiaryType.USER)
                    .beneficiaryId(p.getUser().getId())
                    .amountMinor(amount)
                    .isExcluded(false)
                    .build());
        }

        return new SplitResult(splits, "Equal split among " + count + " participants");
    }

    // ============================================
    // 2. EQUAL FAMILY SPLIT
    // ============================================
    private static SplitResult equalFamilySplit(
            long amountMinor,
            List<Family> families,
            List<TripParticipant> participants,
            UUID payerId,
            Set<UUID> excludedParticipantIds
    ) {
        // Filter families that have at least one active, non-excluded member
        List<Family> eligibleFamilies = families.stream()
                .filter(f -> f.getMembers().stream()
                        .anyMatch(m -> {
                            TripParticipant tp = findParticipant(participants, m.getUser().getId());
                            return tp != null && tp.isActive() && !excludedParticipantIds.contains(m.getUser().getId());
                        }))
                .toList();

        if (eligibleFamilies.isEmpty()) {
            throw new SplitValidationException("No eligible families for equal family split");
        }

        int familyCount = eligibleFamilies.size();
        long baseAmount = amountMinor / familyCount;
        long remainder = amountMinor % familyCount;

        List<ExpenseSplit> splits = new ArrayList<>();
        for (int i = 0; i < eligibleFamilies.size(); i++) {
            Family family = eligibleFamilies.get(i);
            long amount = baseAmount + (i < remainder ? 1 : 0);
            splits.add(ExpenseSplit.builder()
                    .beneficiaryType(BeneficiaryType.FAMILY)
                    .beneficiaryId(family.getId())
                    .amountMinor(amount)
                    .isExcluded(false)
                    .build());
        }

        return new SplitResult(splits, "Equal split among " + familyCount + " families");
    }

    // ============================================
    // 3. CUSTOM INDIVIDUAL SPLIT
    // ============================================
    private static SplitResult customIndividualSplit(
            long amountMinor,
            List<ExpenseSplit> customSplits,
            List<TripParticipant> participants,
            UUID payerId,
            Set<UUID> excludedParticipantIds
    ) {
        validateCustomSplits(customSplits, amountMinor, BeneficiaryType.USER);

        List<ExpenseSplit> splits = new ArrayList<>();
        for (ExpenseSplit split : customSplits) {
            if (split.getBeneficiaryType() != BeneficiaryType.USER) {
                throw new SplitValidationException("CUSTOM_INDIVIDUAL requires USER beneficiaries");
            }
            // Verify participant exists and is active
            TripParticipant tp = findParticipant(participants, split.getBeneficiaryId());
            if (tp == null || !tp.isActive() || excludedParticipantIds.contains(split.getBeneficiaryId())) {
                throw new SplitValidationException("Invalid beneficiary: " + split.getBeneficiaryId());
            }
            splits.add(ExpenseSplit.builder()
                    .beneficiaryType(BeneficiaryType.USER)
                    .beneficiaryId(split.getBeneficiaryId())
                    .amountMinor(split.getAmountMinor())
                    .isExcluded(split.isExcluded())
                    .build());
        }
        return new SplitResult(splits, "Custom individual split");
    }

    // ============================================
    // 4. CUSTOM FAMILY SPLIT
    // ============================================
    private static SplitResult customFamilySplit(
            long amountMinor,
            List<ExpenseSplit> customSplits,
            List<Family> families,
            List<TripParticipant> participants,
            UUID payerId,
            Set<UUID> excludedParticipantIds
    ) {
        validateCustomSplits(customSplits, amountMinor, BeneficiaryType.FAMILY);

        List<ExpenseSplit> splits = new ArrayList<>();
        for (ExpenseSplit split : customSplits) {
            if (split.getBeneficiaryType() != BeneficiaryType.FAMILY) {
                throw new SplitValidationException("CUSTOM_FAMILY requires FAMILY beneficiaries");
            }
            // Verify family exists and has active members
            Family family = families.stream()
                    .filter(f -> f.getId().equals(split.getBeneficiaryId()))
                    .findFirst()
                    .orElseThrow(() -> new SplitValidationException("Family not found: " + split.getBeneficiaryId()));

            boolean hasActiveMember = family.getMembers().stream()
                    .anyMatch(m -> {
                        TripParticipant tp = findParticipant(participants, m.getUser().getId());
                        return tp != null && tp.isActive() && !excludedParticipantIds.contains(m.getUser().getId());
                    });
            if (!hasActiveMember) {
                throw new SplitValidationException("Family has no eligible members: " + family.getName());
            }
            splits.add(ExpenseSplit.builder()
                    .beneficiaryType(BeneficiaryType.FAMILY)
                    .beneficiaryId(split.getBeneficiaryId())
                    .amountMinor(split.getAmountMinor())
                    .isExcluded(split.isExcluded())
                    .build());
        }
        return new SplitResult(splits, "Custom family split");
    }

    // ============================================
    // 5. PERCENTAGE SPLIT
    // ============================================
    private static SplitResult percentageSplit(
            long amountMinor,
            List<ExpenseSplit> customSplits,
            List<TripParticipant> participants,
            List<Family> families,
            UUID payerId,
            Set<UUID> excludedParticipantIds
    ) {
        if (customSplits.isEmpty()) {
            throw new SplitValidationException("Percentage splits cannot be empty");
        }

        // Validate percentages sum to 100
        BigDecimal totalPercentage = customSplits.stream()
                .map(s -> s.getPercentage() != null ? s.getPercentage() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (totalPercentage.compareTo(BigDecimal.valueOf(100)) != 0) {
            throw new SplitValidationException("Percentages must sum to 100%, got " + totalPercentage + "%");
        }

        List<ExpenseSplit> splits = new ArrayList<>();
        long allocated = 0;

        for (int i = 0; i < customSplits.size(); i++) {
            ExpenseSplit split = customSplits.get(i);
            if (!isValidBeneficiary(split, participants, families, excludedParticipantIds)) {
                throw new SplitValidationException("Invalid beneficiary for percentage: " + split.getBeneficiaryId());
            }

            long amount;
            if (i == customSplits.size() - 1) {
                // Last one gets remainder to handle rounding
                amount = amountMinor - allocated;
            } else {
                amount = BigDecimal.valueOf(amountMinor)
                        .multiply(split.getPercentage())
                        .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP)
                        .longValue();
                allocated += amount;
            }

            splits.add(ExpenseSplit.builder()
                    .beneficiaryType(split.getBeneficiaryType())
                    .beneficiaryId(split.getBeneficiaryId())
                    .amountMinor(amount)
                    .percentage(split.getPercentage())
                    .isExcluded(split.isExcluded())
                    .build());
        }

        return new SplitResult(splits, "Percentage split");
    }

    // ============================================
    // 6. WEIGHTED SPLIT
    // ============================================
    private static SplitResult weightedSplit(
            long amountMinor,
            List<ExpenseSplit> customSplits,
            List<TripParticipant> participants,
            List<Family> families,
            UUID payerId,
            Set<UUID> excludedParticipantIds
    ) {
        if (customSplits.isEmpty()) {
            throw new SplitValidationException("Weighted splits cannot be empty");
        }

        // Validate all have weights
        for (ExpenseSplit split : customSplits) {
            if (split.getWeight() == null || split.getWeight().compareTo(BigDecimal.ZERO) <= 0) {
                throw new SplitValidationException("All weighted splits must have positive weight");
            }
        }

        BigDecimal totalWeight = customSplits.stream()
                .map(s -> s.getWeight() != null ? s.getWeight() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<ExpenseSplit> splits = new ArrayList<>();
        long allocated = 0;

        for (int i = 0; i < customSplits.size(); i++) {
            ExpenseSplit split = customSplits.get(i);
            if (!isValidBeneficiary(split, participants, families, excludedParticipantIds)) {
                throw new SplitValidationException("Invalid beneficiary for weighted: " + split.getBeneficiaryId());
            }

            long amount;
            if (i == customSplits.size() - 1) {
                amount = amountMinor - allocated;
            } else {
                amount = BigDecimal.valueOf(amountMinor)
                        .multiply(split.getWeight())
                        .divide(totalWeight, 0, RoundingMode.HALF_UP)
                        .longValue();
                allocated += amount;
            }

            splits.add(ExpenseSplit.builder()
                    .beneficiaryType(split.getBeneficiaryType())
                    .beneficiaryId(split.getBeneficiaryId())
                    .amountMinor(amount)
                    .weight(split.getWeight())
                    .isExcluded(split.isExcluded())
                    .build());
        }

        return new SplitResult(splits, "Weighted split");
    }

    // ============================================
    // 7. SELECTED PARTICIPANTS SPLIT
    // ============================================
    private static SplitResult selectedParticipantsSplit(
            long amountMinor,
            List<ExpenseSplit> customSplits,
            List<TripParticipant> participants,
            UUID payerId,
            Set<UUID> excludedParticipantIds
    ) {
        // Similar to equal individual but only for selected participants
        List<UUID> selectedIds = customSplits.stream()
                .filter(s -> !s.isExcluded())
                .map(ExpenseSplit::getBeneficiaryId)
                .toList();

        if (selectedIds.isEmpty()) {
            throw new SplitValidationException("No participants selected");
        }

        List<TripParticipant> selected = participants.stream()
                .filter(p -> selectedIds.contains(p.getUser().getId()) && p.isActive() && !excludedParticipantIds.contains(p.getUser().getId()))
                .toList();

        if (selected.isEmpty()) {
            throw new SplitValidationException("No valid selected participants");
        }

        // Check if custom amounts provided
        boolean hasCustomAmounts = customSplits.stream().anyMatch(s -> s.getAmountMinor() != null && s.getAmountMinor() > 0);

        if (hasCustomAmounts) {
            return customIndividualSplit(amountMinor, customSplits, participants, payerId, excludedParticipantIds);
        } else {
            // Equal among selected
            int count = selected.size();
            long baseAmount = amountMinor / count;
            long remainder = amountMinor % count;

            List<ExpenseSplit> splits = new ArrayList<>();
            for (int i = 0; i < selected.size(); i++) {
                TripParticipant p = selected.get(i);
                long amount = baseAmount + (i < remainder ? 1 : 0);
                splits.add(ExpenseSplit.builder()
                        .beneficiaryType(BeneficiaryType.USER)
                        .beneficiaryId(p.getUser().getId())
                        .amountMinor(amount)
                        .isExcluded(false)
                        .build());
            }
            return new SplitResult(splits, "Equal split among " + count + " selected participants");
        }
    }

    // ============================================
    // 8. FAMILY SIZE SPLIT
    // ============================================
    private static SplitResult familySizeSplit(
            long amountMinor,
            List<Family> families,
            List<TripParticipant> participants,
            UUID payerId,
            Set<UUID> excludedParticipantIds
    ) {
        // Count eligible members per family
        Map<Family, Integer> familyMemberCounts = new HashMap<>();
        int totalMembers = 0;

        for (Family family : families) {
            int count = (int) family.getMembers().stream()
                    .filter(m -> {
                        TripParticipant tp = findParticipant(participants, m.getUser().getId());
                        return tp != null && tp.isActive() && !excludedParticipantIds.contains(m.getUser().getId());
                    })
                    .count();
            if (count > 0) {
                familyMemberCounts.put(family, count);
                totalMembers += count;
            }
        }

        if (familyMemberCounts.isEmpty()) {
            throw new SplitValidationException("No eligible family members for family-size split");
        }

        List<ExpenseSplit> splits = new ArrayList<>();
        long allocated = 0;
        int processed = 0;

        for (Map.Entry<Family, Integer> entry : familyMemberCounts.entrySet()) {
            Family family = entry.getKey();
            int memberCount = entry.getValue();
            processed++;

            long amount;
            if (processed == familyMemberCounts.size()) {
                amount = amountMinor - allocated;
            } else {
                amount = BigDecimal.valueOf(amountMinor)
                        .multiply(BigDecimal.valueOf(memberCount))
                        .divide(BigDecimal.valueOf(totalMembers), 0, RoundingMode.HALF_UP)
                        .longValue();
                allocated += amount;
            }

            splits.add(ExpenseSplit.builder()
                    .beneficiaryType(BeneficiaryType.FAMILY)
                    .beneficiaryId(family.getId())
                    .amountMinor(amount)
                    .isExcluded(false)
                    .build());
        }

        return new SplitResult(splits, "Family-size split among " + totalMembers + " members");
    }

    // ============================================
    // 9. MIXED SPLIT
    // ============================================
    private static SplitResult mixedSplit(
            long amountMinor,
            List<ExpenseSplit> customSplits,
            List<TripParticipant> participants,
            List<Family> families,
            UUID payerId,
            Set<UUID> excludedParticipantIds
    ) {
        // Mixed allows different methods for different beneficiaries
        // For simplicity, we treat it as custom with both USER and FAMILY types allowed
        validateCustomSplits(customSplits, amountMinor, null); // Allow both types

        List<ExpenseSplit> splits = new ArrayList<>();
        for (ExpenseSplit split : customSplits) {
            if (split.getBeneficiaryType() == BeneficiaryType.USER) {
                TripParticipant tp = findParticipant(participants, split.getBeneficiaryId());
                if (tp == null || !tp.isActive() || excludedParticipantIds.contains(split.getBeneficiaryId())) {
                    throw new SplitValidationException("Invalid user beneficiary: " + split.getBeneficiaryId());
                }
            } else {
                Family family = families.stream()
                        .filter(f -> f.getId().equals(split.getBeneficiaryId()))
                        .findFirst()
                        .orElseThrow(() -> new SplitValidationException("Family not found: " + split.getBeneficiaryId()));
            }
            splits.add(ExpenseSplit.builder()
                    .beneficiaryType(split.getBeneficiaryType())
                    .beneficiaryId(split.getBeneficiaryId())
                    .amountMinor(split.getAmountMinor())
                    .weight(split.getWeight())
                    .percentage(split.getPercentage())
                    .isExcluded(split.isExcluded())
                    .build());
        }

        return new SplitResult(splits, "Mixed split");
    }

    // ============================================
    // VALIDATION HELPERS
    // ============================================
    private static void validateCustomSplits(
            List<ExpenseSplit> customSplits,
            long amountMinor,
            BeneficiaryType requiredType
    ) {
        if (customSplits == null || customSplits.isEmpty()) {
            throw new SplitValidationException("Custom splits cannot be empty");
        }

        long totalAllocated = customSplits.stream()
                .filter(s -> !s.isExcluded())
                .mapToLong(ExpenseSplit::getAmountMinor)
                .sum();

        if (totalAllocated != amountMinor) {
            throw new SplitValidationException(
                    "Split amounts (" + totalAllocated + ") must equal expense amount (" + amountMinor + ")");
        }

        if (requiredType != null) {
            for (ExpenseSplit split : customSplits) {
                if (split.getBeneficiaryType() != requiredType) {
                    throw new SplitValidationException("Expected " + requiredType + " beneficiaries");
                }
            }
        }
    }

    private static TripParticipant findParticipant(List<TripParticipant> participants, UUID userId) {
        return participants.stream()
                .filter(p -> p.getUser().getId().equals(userId))
                .findFirst()
                .orElse(null);
    }

    private static boolean isValidBeneficiary(
            ExpenseSplit split,
            List<TripParticipant> participants,
            List<Family> families,
            Set<UUID> excludedParticipantIds
    ) {
        if (split.getBeneficiaryType() == BeneficiaryType.FAMILY) {
            return families != null && families.stream().anyMatch(f -> f.getId().equals(split.getBeneficiaryId()));
        }
        TripParticipant tp = findParticipant(participants, split.getBeneficiaryId());
        return tp != null && tp.isActive() && !excludedParticipantIds.contains(split.getBeneficiaryId());
    }

    // ============================================
    // RESULT CLASSES
    // ============================================
    public static class SplitResult {
        private final List<ExpenseSplit> splits;
        private final String description;

        public SplitResult(List<ExpenseSplit> splits, String description) {
            this.splits = splits;
            this.description = description;
        }

        public List<ExpenseSplit> getSplits() { return splits; }
        public String getDescription() { return description; }
    }

    public static class SplitValidationException extends RuntimeException {
        public SplitValidationException(String message) {
            super(message);
        }
    }
}