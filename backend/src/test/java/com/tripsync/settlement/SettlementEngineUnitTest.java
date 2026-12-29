package com.tripsync.settlement;

import com.tripsync.expense.BeneficiaryType;
import com.tripsync.expense.Expense;
import com.tripsync.expense.ExpenseSplit;
import com.tripsync.expense.ExpenseStatus;
import com.tripsync.trip.ParticipantRole;
import com.tripsync.trip.TripParticipant;
import com.tripsync.user.User;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class SettlementEngineUnitTest {

    private final SettlementEngine engine = new SettlementEngine();

    @Test
    void calculatesBalancesAndMinimizedSuggestions() {
        UUID u1 = UUID.randomUUID();
        UUID u2 = UUID.randomUUID();
        UUID u3 = UUID.randomUUID();

        User alice = User.builder().id(u1).fullName("Alice").build();
        User bob = User.builder().id(u2).fullName("Bob").build();
        User charlie = User.builder().id(u3).fullName("Charlie").build();

        List<TripParticipant> participants = List.of(
                TripParticipant.builder().user(alice).role(ParticipantRole.CREATOR).isActive(true).build(),
                TripParticipant.builder().user(bob).role(ParticipantRole.INDIVIDUAL).isActive(true).build(),
                TripParticipant.builder().user(charlie).role(ParticipantRole.INDIVIDUAL).isActive(true).build()
        );

        Expense expense = Expense.builder()
                .id(UUID.randomUUID())
                .paidBy(alice)
                .amountMinor(3000L)
                .status(ExpenseStatus.CONFIRMED)
                .build();
        expense.setSplits(Set.of(
                ExpenseSplit.builder().beneficiaryType(BeneficiaryType.USER).beneficiaryId(u1).amountMinor(1000L).build(),
                ExpenseSplit.builder().beneficiaryType(BeneficiaryType.USER).beneficiaryId(u2).amountMinor(1000L).build(),
                ExpenseSplit.builder().beneficiaryType(BeneficiaryType.USER).beneficiaryId(u3).amountMinor(1000L).build()
        ));

        SettlementEngine.SettlementResult result = engine.calculateBalances(
                List.of(expense), participants, List.of(), List.of(), List.of());

        assertThat(result.getBalances()).hasSize(3);
        assertThat(result.getSuggestions()).hasSize(2);
        long suggestedTotal = result.getSuggestions().stream()
                .mapToLong(SettlementEngine.SettlementSuggestion::getAmountMinor)
                .sum();
        assertThat(suggestedTotal).isEqualTo(2000L);
        assertThat(result.getSuggestions()).allSatisfy(s -> assertThat(s.getTo().getUserId()).isEqualTo(u1));
    }

    @Test
    void confirmedSettlementReducesRemainingSuggestions() {
        UUID u1 = UUID.randomUUID();
        UUID u2 = UUID.randomUUID();
        User alice = User.builder().id(u1).fullName("Alice").build();
        User bob = User.builder().id(u2).fullName("Bob").build();

        List<TripParticipant> participants = List.of(
                TripParticipant.builder().user(alice).role(ParticipantRole.CREATOR).isActive(true).build(),
                TripParticipant.builder().user(bob).role(ParticipantRole.INDIVIDUAL).isActive(true).build()
        );

        Expense expense = Expense.builder()
                .id(UUID.randomUUID())
                .paidBy(alice)
                .amountMinor(2000L)
                .status(ExpenseStatus.CONFIRMED)
                .build();
        expense.setSplits(Set.of(
                ExpenseSplit.builder().beneficiaryType(BeneficiaryType.USER).beneficiaryId(u1).amountMinor(1000L).build(),
                ExpenseSplit.builder().beneficiaryType(BeneficiaryType.USER).beneficiaryId(u2).amountMinor(1000L).build()
        ));

        Settlement partial = Settlement.builder()
                .fromUser(bob)
                .toUser(alice)
                .amountMinor(400L)
                .status(PaymentStatus.CONFIRMED)
                .build();

        SettlementEngine.SettlementResult result = engine.calculateBalances(
                List.of(expense), participants, List.of(), List.of(partial), List.of());

        assertThat(result.getSuggestions()).hasSize(1);
        assertThat(result.getSuggestions().get(0).getAmountMinor()).isEqualTo(600L);
    }
}
