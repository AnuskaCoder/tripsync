package com.tripsync.family;

import com.tripsync.user.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FamilyMemberResponse {
    private UUID id;
    private UUID familyId;
    private UUID userId;
    private User user;
    private String relation;
    private Boolean isAdult;
    private java.math.BigDecimal expenseWeight;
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
        public Builder expenseWeight(java.math.BigDecimal v) { value.expenseWeight = v; return this; }
        public Builder createdAt(OffsetDateTime v) { value.createdAt = v; return this; }
        public FamilyMemberResponse build() { return value; }
    }
}