package com.tripsync.family;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FamilyMemberAddRequest {
    @NotNull
    private UUID userId;

    @Size(max = 50)
    private String relation;

    @Builder.Default
    private Boolean isAdult = true;

    public UUID getUserId() {
        return userId;
    }

    public String getRelation() {
        return relation;
    }

    public Boolean getIsAdult() {
        return isAdult;
    }
}
