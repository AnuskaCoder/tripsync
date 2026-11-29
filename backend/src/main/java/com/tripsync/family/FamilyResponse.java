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
}
