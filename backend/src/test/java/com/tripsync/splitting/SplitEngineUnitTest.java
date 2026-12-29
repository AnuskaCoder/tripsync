package com.tripsync.splitting;

import com.tripsync.expense.BeneficiaryType;
import com.tripsync.expense.ExpenseSplit;
import com.tripsync.expense.SplitMethod;
import com.tripsync.family.Family;
import com.tripsync.family.FamilyMember;
import com.tripsync.trip.ParticipantRole;
import com.tripsync.trip.TripParticipant;
import com.tripsync.user.User;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SplitEngineUnitTest {

    private final SplitEngine engine = new SplitEngine();

    private TripParticipant participant(UUID userId, String name) {
        return TripParticipant.builder()
                .id(UUID.randomUUID())
                .user(User.builder().id(userId).fullName(name).build())
                .role(ParticipantRole.INDIVIDUAL)
                .isActive(true)
                .build();
    }

    @Test
    void equalIndividualDistributesExactPaiseRemainder() {
        UUID u1 = UUID.randomUUID();
        UUID u2 = UUID.randomUUID();
        UUID u3 = UUID.randomUUID();
        List<TripParticipant> participants = List.of(
                participant(u1, "Alice"),
                participant(u2, "Bob"),
                participant(u3, "Charlie")
        );

        SplitEngine.SplitResult result = engine.calculateSplits(
                1000L, SplitMethod.EQUAL_INDIVIDUAL, participants, List.of(), List.of(), u1, Set.of());

        assertThat(result.getSplits()).hasSize(3);
        long total = result.getSplits().stream().mapToLong(ExpenseSplit::getAmountMinor).sum();
        assertThat(total).isEqualTo(1000L);
        assertThat(result.getSplits().get(0).getAmountMinor()).isEqualTo(334L);
        assertThat(result.getSplits().get(1).getAmountMinor()).isEqualTo(333L);
        assertThat(result.getSplits().get(2).getAmountMinor()).isEqualTo(333L);
    }

    @Test
    void equalIndividualRespectsExcludedParticipants() {
        UUID u1 = UUID.randomUUID();
        UUID u2 = UUID.randomUUID();
        UUID u3 = UUID.randomUUID();
        List<TripParticipant> participants = List.of(
                participant(u1, "Alice"),
                participant(u2, "Bob"),
                participant(u3, "Charlie")
        );

        SplitEngine.SplitResult result = engine.calculateSplits(
                1000L, SplitMethod.EQUAL_INDIVIDUAL, participants, List.of(), List.of(), u1, Set.of(u3));

        assertThat(result.getSplits()).hasSize(2);
        assertThat(result.getSplits()).extracting(ExpenseSplit::getBeneficiaryId)
                .containsExactlyInAnyOrder(u1, u2);
        assertThat(result.getSplits().stream().mapToLong(ExpenseSplit::getAmountMinor).sum()).isEqualTo(1000L);
    }

    @Test
    void percentageSplitSupportsFamilyBeneficiaries() {
        UUID u1 = UUID.randomUUID();
        UUID famId = UUID.randomUUID();
        Family fam = Family.builder().name("Sharma Family").build();
        fam.setId(famId);
        List<TripParticipant> participants = List.of(participant(u1, "Alice"));
        List<ExpenseSplit> custom = List.of(
                ExpenseSplit.builder()
                        .beneficiaryType(BeneficiaryType.USER)
                        .beneficiaryId(u1)
                        .percentage(new BigDecimal("40"))
                        .build(),
                ExpenseSplit.builder()
                        .beneficiaryType(BeneficiaryType.FAMILY)
                        .beneficiaryId(famId)
                        .percentage(new BigDecimal("60"))
                        .build()
        );

        SplitEngine.SplitResult result = engine.calculateSplits(
                2500L, SplitMethod.PERCENTAGE, participants, List.of(fam), custom, u1, Set.of());

        assertThat(result.getSplits()).hasSize(2);
        assertThat(result.getSplits().get(0).getAmountMinor()).isEqualTo(1000L);
        assertThat(result.getSplits().get(1).getAmountMinor()).isEqualTo(1500L);
    }

    @Test
    void weightedSplitRejectsNonPositiveWeights() {
        UUID u1 = UUID.randomUUID();
        List<TripParticipant> participants = List.of(participant(u1, "Alice"));
        List<ExpenseSplit> invalid = List.of(
                ExpenseSplit.builder()
                        .beneficiaryType(BeneficiaryType.USER)
                        .beneficiaryId(u1)
                        .weight(BigDecimal.ZERO)
                        .build()
        );

        assertThatThrownBy(() -> engine.calculateSplits(
                1000L, SplitMethod.WEIGHTED, participants, List.of(), invalid, u1, Set.of()))
                .isInstanceOf(SplitEngine.SplitValidationException.class);
    }

    @Test
    void familySizeSplitUsesMemberCounts() {
        UUID u1 = UUID.randomUUID();
        UUID u2 = UUID.randomUUID();
        UUID u3 = UUID.randomUUID();
        List<TripParticipant> participants = List.of(
                participant(u1, "Alice"),
                participant(u2, "Bob"),
                participant(u3, "Charlie")
        );
        Family f1 = Family.builder().name("F1").build();
        f1.setId(UUID.randomUUID());
        f1.setMembers(Set.of(
                FamilyMember.builder().user(User.builder().id(u1).build()).family(f1).build()
        ));
        Family f2 = Family.builder().name("F2").build();
        f2.setId(UUID.randomUUID());
        f2.setMembers(Set.of(
                FamilyMember.builder().user(User.builder().id(u2).build()).family(f2).build(),
                FamilyMember.builder().user(User.builder().id(u3).build()).family(f2).build()
        ));

        SplitEngine.SplitResult result = engine.calculateSplits(
                3000L, SplitMethod.FAMILY_SIZE, participants, List.of(f1, f2), List.of(), u1, Set.of());

        assertThat(result.getSplits()).hasSize(2);
        long sum = result.getSplits().stream().mapToLong(ExpenseSplit::getAmountMinor).sum();
        assertThat(sum).isEqualTo(3000L);
    }
}
