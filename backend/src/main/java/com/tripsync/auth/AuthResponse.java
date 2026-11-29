package com.tripsync.auth;

import com.tripsync.user.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {
    private UserInfo user;
    private String accessToken;
    private String refreshToken;

    public AuthResponse(UserInfo user, String accessToken, String refreshToken) {
        this.user = user;
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserInfo {
        private UUID id;
        private String email;
        private String fullName;
        private String avatarUrl;
        private String phone;
        private String upiId;
        private String locale;
        private String timezone;

        public UserInfo(UUID id, String email, String fullName, String avatarUrl,
                        String phone, String upiId, String locale, String timezone) {
            this.id = id;
            this.email = email;
            this.fullName = fullName;
            this.avatarUrl = avatarUrl;
            this.phone = phone;
            this.upiId = upiId;
            this.locale = locale;
            this.timezone = timezone;
        }

        public static UserInfo from(User user) {
            return new UserInfo(user.getId(), user.getEmail(), user.getFullName(), user.getAvatarUrl(),
                    user.getPhone(), user.getUpiId(), user.getLocale(), user.getTimezone());
        }
    }
}
