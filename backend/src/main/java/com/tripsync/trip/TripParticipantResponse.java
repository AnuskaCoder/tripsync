package com.tripsync.trip;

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
public class TripParticipantResponse {
    private UUID id;
    private UUID tripId;
    private UUID userId;
    private User user;
    private ParticipantRole role;
    private OffsetDateTime joinedAt;
    private OffsetDateTime leftAt;
    private Boolean isActive;
    private UUID familyId;
    private String familyName;

    public static TripParticipantResponse from(TripParticipant participant) {
        return TripParticipantResponse.builder()
                .id(participant.getId())
                .tripId(participant.getTrip().getId())
                .userId(participant.getUser().getId())
                .user(participant.getUser())
                .role(participant.getRole())
                .joinedAt(participant.getJoinedAt())
                .leftAt(participant.getLeftAt())
                .isActive(participant.isActive())
                .build();
    }
}
