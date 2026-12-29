package com.tripsync.family;

import com.tripsync.user.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FamilyResponse {
    private UUID id;
    private UUID tripId;
    private String name;
    private UUID representativeId;
    private User representative;
    private Integer memberCount;
    private List<FamilyMemberResponse> members;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final FamilyResponse value = new FamilyResponse();
        public Builder id(UUID v) { value.id = v; return this; }
        public Builder tripId(UUID v) { value.tripId = v; return this; }
        public Builder name(String v) { value.name = v; return this; }
        public Builder representativeId(UUID v) { value.representativeId = v; return this; }
        public Builder representative(User v) { value.representative = v; return this; }
        public Builder memberCount(Integer v) { value.memberCount = v; return this; }
        public Builder members(List<FamilyMemberResponse> v) { value.members = v; return this; }
        public Builder createdAt(OffsetDateTime v) { value.createdAt = v; return this; }
        public Builder updatedAt(OffsetDateTime v) { value.updatedAt = v; return this; }
        public FamilyResponse build() { return value; }
    }

    public static FamilyResponse from(Family family) {
        return from(family, java.util.List.of());
    }

    public static FamilyResponse from(Family family, List<FamilyMember> members) {
        List<FamilyMemberResponse> responses = members == null ? java.util.List.of()
                : members.stream().map(member -> FamilyMemberResponse.builder()
                        .id(member.getId())
                        .familyId(member.getFamily().getId())
                        .userId(member.getUser().getId())
                        .user(member.getUser())
                        .relation(member.getRelation())
                        .isAdult(member.isAdult())
                        .expenseWeight(member.getExpenseWeight())
                        .createdAt(member.getCreatedAt())
                        .build())
                .toList();
        return FamilyResponse.builder()
                .id(family.getId())
                .tripId(family.getTrip().getId())
                .name(family.getName())
                .representativeId(family.getRepresentative().getId())
                .representative(family.getRepresentative())
                .memberCount(responses.size())
                .members(responses)
                .createdAt(family.getCreatedAt())
                .updatedAt(family.getUpdatedAt())
                .build();
    }
}