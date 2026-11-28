package com.tripsync.trip;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InvitationCreateRequest {
    @NotNull
    @Email
    private String email;

    private ParticipantRole role = ParticipantRole.INDIVIDUAL;

    private UUID familyId;
}