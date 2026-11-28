package com.tripsync.trip;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InvitationAcceptRequest {
    @NotBlank
    @Size(min = 2, max = 255)
    private String fullName;

    @NotBlank
    @Size(min = 8, max = 100)
    private String password;
}