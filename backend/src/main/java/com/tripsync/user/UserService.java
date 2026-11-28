package com.tripsync.user;

import com.tripsync.auth.AuthService;
import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final UserRepository userRepository;
    private final AuthService authService;
    // private final S3Service s3Service; // TODO: Implement when S3 is configured

    public User getCurrentUser(UUID userId) {
        return authService.getUserById(userId);
    }

    @Transactional
    public User updateProfile(UUID userId, UserProfileUpdateRequest request) {
        User user = authService.getUserById(userId);

        if (request.getFullName() != null) {
            user.setFullName(request.getFullName());
        }
        if (request.getPhone() != null) {
            user.setPhone(request.getPhone());
        }
        if (request.getUpiId() != null) {
            user.setUpiId(request.getUpiId());
        }
        if (request.getLocale() != null) {
            user.setLocale(request.getLocale());
        }
        if (request.getTimezone() != null) {
            user.setTimezone(request.getTimezone());
        }

        user = userRepository.save(user);
        log.info("Profile updated for user: {}", userId);
        return user;
    }

    @Transactional
    public String uploadAvatar(UUID userId, MultipartFile file) throws IOException {
        // TODO: Implement S3 upload
        // String url = s3Service.uploadAvatar(userId, file);
        // User user = authService.getUserById(userId);
        // user.setAvatarUrl(url);
        // userRepository.save(user);
        // return url;
        throw new TripSyncException(ErrorCode.INTERNAL_ERROR, "Avatar upload not yet implemented");
    }

    @Transactional
    public void changePassword(UUID userId, String currentPassword, String newPassword) {
        User user = authService.getUserById(userId);
        // TODO: Implement password change with current password verification
        throw new TripSyncException(ErrorCode.INTERNAL_ERROR, "Password change not yet implemented");
    }

    @Transactional
    public void deactivateAccount(UUID userId) {
        User user = authService.getUserById(userId);
        user.setActive(false);
        userRepository.save(user);
        // TODO: Revoke all refresh tokens
        log.info("Account deactivated for user: {}", userId);
    }
}