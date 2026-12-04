package com.tripsync.settlement;

import com.tripsync.expense.Expense;
import com.tripsync.expense.ExpenseSplit;
import com.tripsync.family.Family;
import com.tripsync.family.FamilyMember;
import com.tripsync.trip.TripParticipant;
import com.tripsync.user.User;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

@Component
public class SettlementEngine {

    public SettlementResult calculateBalances(
            List<Expense> expenses,
            List<TripParticipant> participants,
            List<Family> families,
            List<Settlement> existingSettlements,
            List<Payment> existingPayments
    ) {
        // Calculate net balance for each participant
        Map<UUID, Long> userBalances = new HashMap<>();
        Map<UUID, Long> userPaid = new HashMap<>();
        Map<UUID, Long> userShare = new HashMap<>();

        // Initialize all participants with zero
        for (TripParticipant tp : participants) {
            if (tp.isActive()) {
                userBalances.put(tp.getUser().getId(), 0L);
                userPaid.put(tp.getUser().getId(), 0L);
                userShare.put(tp.getUser().getId(), 0L);
            }
        }

        // Process expenses to calculate paid and share amounts
        for (Expense expense : expenses) {
            if (expense.getStatus() != com.tripsync.expense.ExpenseStatus.CONFIRMED) {
                continue;
            }

            UUID paidById = expense.getPaidBy().getId();
            userPaid.merge(paidById, expense.getAmountMinor(), Long::sum);

            // Distribute shares based on splits
            for (ExpenseSplit split : expense.getSplits()) {
                if (split.isExcluded()) continue;

                if (split.getBeneficiaryType() == com.tripsync.expense.BeneficiaryType.USER) {
                    userShare.merge(split.getBeneficiaryId(), split.getAmountMinor(), Long::sum);
                } else if (split.getBeneficiaryType() == com.tripsync.expense.BeneficiaryType.FAMILY) {
                    // Distribute family amount among active family members
                    Family family = families.stream()
                            .filter(f -> f.getId().equals(split.getBeneficiaryId()))
                            .findFirst()
                            .orElse(null);
                    if (family != null) {
                        List<FamilyMember> activeMembers = family.getMembers().stream()
                                .filter(m -> {
                                    TripParticipant tp = findParticipant(participants, m.getUser().getId());
                                    return tp != null && tp.isActive();
                                })
                                .toList();

                        if (!activeMembers.isEmpty()) {
                            long perMember = split.getAmountMinor() / activeMembers.size();
                            long remainder = split.getAmountMinor() % activeMembers.size();

                            for (int i = 0; i < activeMembers.size(); i++) {
                                UUID memberId = activeMembers.get(i).getUser().getId();
                                long amount = perMember + (i < remainder ? 1 : 0);
                                userShare.merge(memberId, amount, Long::sum);
                            }
                        }
                    }
                }
            }
        }

        // Calculate net balance (positive = gets back, negative = owes)
        for (UUID userId : userBalances.keySet()) {
            long paid = userPaid.getOrDefault(userId, 0L);
            long share = userShare.getOrDefault(userId, 0L);
            userBalances.put(userId, paid - share);
        }

        // Apply existing settlements
        for (Settlement settlement : existingSettlements) {
            if (settlement.getStatus() == PaymentStatus.CONFIRMED) {
                userBalances.merge(settlement.getFromUser().getId(), settlement.getAmountMinor(), Long::sum);
                userBalances.merge(settlement.getToUser().getId(), -settlement.getAmountMinor(), Long::sum);
            }
        }

        // Apply existing payments
        for (Payment payment : existingPayments) {
            if (payment.getStatus() == PaymentStatus.CONFIRMED) {
                userBalances.merge(payment.getSender().getId(), payment.getAmountMinor(), Long::sum);
                userBalances.merge(payment.getReceiver().getId(), -payment.getAmountMinor(), Long::sum);
            }
        }

        // Build participant balances
        List<ParticipantBalance> balances = new ArrayList<>();
        for (TripParticipant tp : participants) {
            if (!tp.isActive()) continue;
            UUID userId = tp.getUser().getId();
            long balance = userBalances.getOrDefault(userId, 0L);
            long paid = userPaid.getOrDefault(userId, 0L);
            long share = userShare.getOrDefault(userId, 0L);

            balances.add(new ParticipantBalance(
                    userId,
                    tp.getUser(),
                    paid,
                    share,
                    balance,
                    false,
                    null,
                    null
            ));
        }

        // Add family balances if needed (aggregate family member balances)
        Map<Family, FamilyBalance> familyBalances = new HashMap<>();
        for (Family family : families) {
            long familyPaid = 0L;
            long familyShare = 0L;
            long familyBalance = 0L;
            int memberCount = 0;

            for (FamilyMember member : family.getMembers()) {
                TripParticipant tp = findParticipant(participants, member.getUser().getId());
                if (tp != null && tp.isActive()) {
                    UUID memberId = member.getUser().getId();
                    familyPaid += userPaid.getOrDefault(memberId, 0L);
                    familyShare += userShare.getOrDefault(memberId, 0L);
                    familyBalance += userBalances.getOrDefault(memberId, 0L);
                    memberCount++;
                }
            }

            if (memberCount > 0) {
                familyBalances.put(family, new FamilyBalance(family, familyPaid, familyShare, familyBalance, memberCount));
            }
        }

        // Generate settlement suggestions (greedy algorithm - minimize transactions)
        List<SettlementSuggestion> suggestions = generateSuggestions(balances);

        return new SettlementResult(balances, suggestions, familyBalances.values().stream().toList());
    }

    private static List<SettlementSuggestion> generateSuggestions(List<ParticipantBalance> balances) {
        // Separate creditors (positive balance) and debtors (negative balance)
        List<ParticipantBalance> creditors = balances.stream()
                .filter(b -> b.getBalanceMinor() > 0)
                .sorted(Comparator.comparingLong(ParticipantBalance::getBalanceMinor).reversed())
                .collect(Collectors.toList());

        List<ParticipantBalance> debtors = balances.stream()
                .filter(b -> b.getBalanceMinor() < 0)
                .sorted(Comparator.comparingLong(ParticipantBalance::getBalanceMinor))
                .collect(Collectors.toList());

        List<SettlementSuggestion> suggestions = new ArrayList<>();
        int creditorIndex = 0;
        int debtorIndex = 0;

        while (creditorIndex < creditors.size() && debtorIndex < debtors.size()) {
            ParticipantBalance creditor = creditors.get(creditorIndex);
            ParticipantBalance debtor = debtors.get(debtorIndex);

            long creditAmount = creditor.getBalanceMinor();
            long debtAmount = -debtor.getBalanceMinor();
            long transferAmount = Math.min(creditAmount, debtAmount);

            suggestions.add(new SettlementSuggestion(debtor, creditor, transferAmount));

            // Update remaining balances
            creditors.set(creditorIndex, new ParticipantBalance(
                    creditor.getUserId(),
                    creditor.getUser(),
                    creditor.getTotalPaidMinor(),
                    creditor.getTotalShareMinor(),
                    creditAmount - transferAmount,
                    creditor.isFamily(),
                    creditor.getFamilyId(),
                    creditor.getFamilyName()
            ));

            debtors.set(debtorIndex, new ParticipantBalance(
                    debtor.getUserId(),
                    debtor.getUser(),
                    debtor.getTotalPaidMinor(),
                    debtor.getTotalShareMinor(),
                    debtor.getBalanceMinor() + transferAmount,
                    debtor.isFamily(),
                    debtor.getFamilyId(),
                    debtor.getFamilyName()
            ));

            if (creditAmount - transferAmount == 0) {
                creditorIndex++;
            }
            if (debtAmount - transferAmount == 0) {
                debtorIndex++;
            }
        }

        return suggestions;
    }

    public static UpiIntent generateUpiIntent(
            UUID senderId,
            UUID receiverId,
            long amountMinor,
            String currency,
            String receiverUpiId,
            String receiverName,
            String note
    ) {
        // Format: upi://pay?pa=receiver@upi&pn=Receiver%20Name&am=100.00&cu=INR&tn=Note
        String amount = String.format("%.2f", amountMinor / 100.0);
        String encodedNote = note != null ? java.net.URLEncoder.encode(note, java.nio.charset.StandardCharsets.UTF_8) : "";
        String encodedName = java.net.URLEncoder.encode(receiverName, java.nio.charset.StandardCharsets.UTF_8);

        String upiUrl = String.format(
                "upi://pay?pa=%s&pn=%s&am=%s&cu=%s%s",
                receiverUpiId,
                encodedName,
                amount,
                currency,
                encodedNote.isEmpty() ? "" : "&tn=" + encodedNote
        );

        // Generate QR code data (same as UPI URL for QR scanning)
        String qrData = upiUrl;

        return new UpiIntent(upiUrl, qrData);
    }

    private static TripParticipant findParticipant(List<TripParticipant> participants, UUID userId) {
        return participants.stream()
                .filter(p -> p.getUser().getId().equals(userId))
                .findFirst()
                .orElse(null);
    }

    // Result classes
    public static class SettlementResult {
        private final List<ParticipantBalance> balances;
        private final List<SettlementSuggestion> suggestions;
        private final List<FamilyBalance> familyBalances;

        public SettlementResult(List<ParticipantBalance> balances, List<SettlementSuggestion> suggestions, List<FamilyBalance> familyBalances) {
            this.balances = balances;
            this.suggestions = suggestions;
            this.familyBalances = familyBalances;
        }

        public List<ParticipantBalance> getBalances() { return balances; }
        public List<SettlementSuggestion> getSuggestions() { return suggestions; }
        public List<FamilyBalance> getFamilyBalances() { return familyBalances; }
    }

    public static class ParticipantBalance {
        private final UUID userId;
        private final User user;
        private final long totalPaidMinor;
        private final long totalShareMinor;
        private final long balanceMinor;
        private final boolean isFamily;
        private final UUID familyId;
        private final String familyName;

        public ParticipantBalance(UUID userId, User user, long totalPaidMinor, long totalShareMinor,
                                  long balanceMinor, boolean isFamily, UUID familyId, String familyName) {
            this.userId = userId;
            this.user = user;
            this.totalPaidMinor = totalPaidMinor;
            this.totalShareMinor = totalShareMinor;
            this.balanceMinor = balanceMinor;
            this.isFamily = isFamily;
            this.familyId = familyId;
            this.familyName = familyName;
        }

        public UUID getUserId() { return userId; }
        public User getUser() { return user; }
        public long getTotalPaidMinor() { return totalPaidMinor; }
        public long getTotalShareMinor() { return totalShareMinor; }
        public long getBalanceMinor() { return balanceMinor; }
        public boolean isFamily() { return isFamily; }
        public UUID getFamilyId() { return familyId; }
        public String getFamilyName() { return familyName; }
    }

    public static class FamilyBalance {
        private final Family family;
        private final long totalPaidMinor;
        private final long totalShareMinor;
        private final long balanceMinor;
        private final int memberCount;

        public FamilyBalance(Family family, long totalPaidMinor, long totalShareMinor,
                             long balanceMinor, int memberCount) {
            this.family = family;
            this.totalPaidMinor = totalPaidMinor;
            this.totalShareMinor = totalShareMinor;
            this.balanceMinor = balanceMinor;
            this.memberCount = memberCount;
        }

        public Family getFamily() { return family; }
        public long getTotalPaidMinor() { return totalPaidMinor; }
        public long getTotalShareMinor() { return totalShareMinor; }
        public long getBalanceMinor() { return balanceMinor; }
        public int getMemberCount() { return memberCount; }
    }

    public static class SettlementSuggestion {
        private final ParticipantBalance from;
        private final ParticipantBalance to;
        private final long amountMinor;

        public SettlementSuggestion(ParticipantBalance from, ParticipantBalance to, long amountMinor) {
            this.from = from;
            this.to = to;
            this.amountMinor = amountMinor;
        }

        public ParticipantBalance getFrom() { return from; }
        public ParticipantBalance getTo() { return to; }
        public long getAmountMinor() { return amountMinor; }
    }

    public static class UpiIntent {
        private final String upiUrl;
        private final String qrCodeData;

        public UpiIntent(String upiUrl, String qrCodeData) {
            this.upiUrl = upiUrl;
            this.qrCodeData = qrCodeData;
        }

        public String getUpiUrl() { return upiUrl; }
        public String getQrCodeData() { return qrCodeData; }
    }
}