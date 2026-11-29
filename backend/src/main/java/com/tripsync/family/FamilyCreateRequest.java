package com.tripsync.family;

import jakarta.validation.constraints.NotBlank;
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
public class FamilyCreateRequest {
    @NotBlank
    @Size(min = 2, max = 100)
    private String name;

    private UUID representativeId;

    public String getName() { return name; }
    public UUID getRepresentativeId() { return representativeId; }
}
