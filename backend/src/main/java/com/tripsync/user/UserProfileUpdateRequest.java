package com.tripsync.user;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserProfileUpdateRequest {
    @Size(min = 2, max = 255)
    private String fullName;

    @Size(max = 30)
    private String phone;

    @Size(max = 100)
    private String upiId;

    @Size(max = 10)
    private String locale;

    @Size(max = 50)
    private String timezone;
}