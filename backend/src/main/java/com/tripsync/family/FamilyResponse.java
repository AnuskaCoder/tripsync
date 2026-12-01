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
        return FamilyResponse.builder()
                .id(family.getId())
                .tripId(family.getTrip().getId())
                .name(family.getName())
                .representativeId(family.getRepresentative().getId())
                .representative(family.getRepresentative())
                .memberCount(family.getMembers() != null ? family.getMembers().size() : 0)
                .createdAt(family.getCreatedAt())
                .updatedAt(family.getUpdatedAt())
                .build();
    }
}

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
class FamilyMemberResponse {
    private UUID id;
    private UUID familyId;
    private UUID userId;
    private User user;
    private String relation;
    private Boolean isAdult;
    private OffsetDateTime createdAt;

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final FamilyMemberResponse value = new FamilyMemberResponse();
        public Builder id(UUID v) { value.id = v; return this; }
        public Builder familyId(UUID v) { value.familyId = v; return this; }
        public Builder userId(UUID v) { value.userId = v; return this; }
        public Builder user(User v) { value.user = v; return this; }
        public Builder relation(String v) { value.relation = v; return this; }
        public Builder isAdult(Boolean v) { value.isAdult = v; return this; }
        public Builder createdAt(OffsetDateTime v) { value.createdAt = v; return this; }
        public FamilyMemberResponse build() { return value; }
    }
}
