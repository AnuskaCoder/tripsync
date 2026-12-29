package com.tripsync.media;

import com.tripsync.common.TripSyncException;
import com.tripsync.common.ErrorCode;
import com.tripsync.common.PageResponse;
import com.tripsync.trip.Trip;
import com.tripsync.trip.TripParticipant;
import com.tripsync.trip.TripParticipantRepository;
import com.tripsync.trip.TripRepository;
import com.tripsync.user.User;
import com.tripsync.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.Builder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MediaService {
    private static final Logger log = LoggerFactory.getLogger(MediaService.class);

    private final MediaRepository mediaRepository;
    private final MediaCommentRepository commentRepository;
    private final MediaLikeRepository likeRepository;
    private final ActivityFeedRepository activityFeedRepository;
    private final TripRepository tripRepository;
    private final TripParticipantRepository participantRepository;
    private final UserRepository userRepository;
    private final MediaAlbumRepository albumRepository;
    private final MediaReactionRepository reactionRepository;
    private final com.tripsync.trip.ItineraryActivityRepository activityRepository;

    private final S3Client s3Client;
    private final S3Presigner s3Presigner;

    @Value("${app.s3.bucket:tripsync-media}")
    private String bucket;

    @Value("${app.s3.region:us-east-1}")
    private String region;

    @Value("${app.s3.endpoint:}")
    private String endpoint;

    private static final long MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of("image/jpeg", "image/png", "image/webp", "image/heic");
    private static final Set<String> ALLOWED_VIDEO_TYPES = Set.of("video/mp4", "video/quicktime", "video/x-msvideo");
    private static final Set<String> ALLOWED_TYPES = new HashSet<>(ALLOWED_IMAGE_TYPES);
    static {
        ALLOWED_TYPES.addAll(ALLOWED_VIDEO_TYPES);
    }

    // ============================================
    // UPLOAD HANDLING
    // ============================================

    public MediaUploadResponse createUploadUrl(UUID tripId, UUID userId, String fileName, String contentType, long fileSize) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        validateFile(contentType, fileSize);

        String key = generateObjectKey(tripId, userId, fileName);
        String uploadUrl = generatePresignedUrl(key, contentType);

        return new MediaUploadResponse(uploadUrl, getPublicUrl(key), UUID.randomUUID());
    }

    @Transactional
    public MediaResponse confirmUpload(UUID tripId, UUID userId, MediaConfirmRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));

        Media media = Media.builder()
                .trip(trip)
                .uploadedBy(user)
                .fileUrl(request.fileUrl())
                .thumbnailUrl(request.thumbnailUrl())
                .fileType(request.fileType())
                .fileSize(request.fileSize())
                .caption(request.caption())
                .takenAt(request.takenAt())
                .latitude(request.latitude())
                .longitude(request.longitude())
                .build();

        media = mediaRepository.save(media);

        // Create activity feed entry
        createActivityFeed(tripId, userId, ActivityType.MEDIA_UPLOAD,
                String.format("%s uploaded a %s", user.getFullName(), getMediaTypeLabel(request.fileType())),
                "MEDIA", media.getId(), Map.of("fileType", request.fileType()));

        log.info("Media uploaded: {} by user {} for trip {}", media.getId(), userId, tripId);
        return toResponse(media, userId);
    }

    // ============================================
    // DIRECT MULTIPART UPLOAD (receipts, avatars)
    // ============================================

    public String uploadFile(UUID tripId, UUID userId, MultipartFile file, String prefix) {
        if (file == null || file.isEmpty()) {
            throw new TripSyncException(ErrorCode.INVALID_INPUT, "File is required");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new TripSyncException(ErrorCode.FILE_TOO_LARGE, "File size exceeds 50MB limit");
        }
        String contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";
        String ext = "";
        String name = file.getOriginalFilename() != null ? file.getOriginalFilename() : "file";
        int dot = name.lastIndexOf('.');
        if (dot > 0) ext = name.substring(dot);
        String key = String.format("%s/%s/%s/%s%s",
                tripId != null ? "trips/" + tripId : "users",
                prefix != null ? prefix : "misc", userId, UUID.randomUUID(), ext);
        try {
            s3Client.putObject(PutObjectRequest.builder()
                            .bucket(bucket).key(key).contentType(contentType).build(),
                    RequestBody.fromInputStream(file.getInputStream(), file.getSize()));
        } catch (IOException e) {
            throw new TripSyncException(ErrorCode.INTERNAL_ERROR, "Failed to read uploaded file", e);
        }
        return getPublicUrl(key);
    }

    public DownloadUrlResponse getDownloadUrl(UUID tripId, UUID mediaId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        Media media = mediaRepository.findByIdAndTripId(mediaId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND));
        String key = extractKeyFromUrl(media.getFileUrl());
        OffsetDateTime expiresAt = OffsetDateTime.now().plusMinutes(60);
        if (key == null) return new DownloadUrlResponse(media.getFileUrl(), expiresAt);
        GetObjectPresignRequest presign = GetObjectPresignRequest.builder()
                .signatureDuration(Duration.ofMinutes(60))
                .getObjectRequest(b -> b.bucket(bucket).key(key))
                .build();
        return new DownloadUrlResponse(s3Presigner.presignGetObject(presign).url().toString(), expiresAt);
    }

    // ============================================
    // MEDIA CRUD
    // ============================================

    public PageResponse<MediaResponse> getMedia(UUID tripId, UUID userId, Pageable pageable) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Page<Media> mediaPage = mediaRepository.findByTripId(tripId, pageable);
        return PageResponse.of(mediaPage.map(m -> toResponse(m, userId)));
    }

    public MediaResponse getMediaById(UUID tripId, UUID mediaId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Media media = mediaRepository.findByIdAndTripId(mediaId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND));

        return toResponse(media, userId);
    }

    @Transactional
    public MediaResponse updateMedia(UUID tripId, UUID mediaId, UUID userId, MediaUpdateRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Media media = mediaRepository.findByIdAndTripId(mediaId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND));

        // Only uploader or trip organizer can update
        if (!media.getUploadedBy().getId().equals(userId)) {
            TripParticipant participant = participantRepository.findByTripIdAndUserId(tripId, userId)
                    .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED));
            if (participant.getRole() != com.tripsync.trip.ParticipantRole.CREATOR &&
                participant.getRole() != com.tripsync.trip.ParticipantRole.ORGANIZER) {
                throw new TripSyncException(ErrorCode.ACCESS_DENIED);
            }
        }

        if (request.caption() != null) {
            media.setCaption(request.caption());
        }

        media = mediaRepository.save(media);
        return toResponse(media, userId);
    }

    @Transactional
    public void deleteMedia(UUID tripId, UUID mediaId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Media media = mediaRepository.findByIdAndTripId(mediaId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND));

        // Only uploader or trip organizer can delete
        if (!media.getUploadedBy().getId().equals(userId)) {
            TripParticipant participant = participantRepository.findByTripIdAndUserId(tripId, userId)
                    .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED));
            if (participant.getRole() != com.tripsync.trip.ParticipantRole.CREATOR &&
                participant.getRole() != com.tripsync.trip.ParticipantRole.ORGANIZER) {
                throw new TripSyncException(ErrorCode.ACCESS_DENIED);
            }
        }

        media.setDeletedAt(OffsetDateTime.now());
        mediaRepository.save(media);

        // Delete from S3 (async in production)
        try {
            deleteFromS3(media.getFileUrl());
            if (media.getThumbnailUrl() != null) {
                deleteFromS3(media.getThumbnailUrl());
            }
        } catch (Exception e) {
            log.warn("Failed to delete media from storage: {}", media.getId(), e);
        }

        log.info("Media deleted: {} by user {}", mediaId, userId);
    }

    // ============================================
    // ALBUMS
    // ============================================

    public List<AlbumView> listAlbums(UUID tripId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        return albumRepository.findByTripIdOrderByCreatedAtAsc(tripId).stream().map(this::toAlbumView).toList();
    }

    @Transactional
    public AlbumView createAlbum(UUID tripId, UUID userId, AlbumRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        if (request.name() == null || request.name().isBlank()) {
            throw new TripSyncException(ErrorCode.INVALID_INPUT, "Album name is required");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));
        MediaAlbum album = albumRepository.save(MediaAlbum.builder()
                .trip(trip).name(request.name()).description(request.description()).createdBy(user).build());
        return toAlbumView(album);
    }

    @Transactional
    public void deleteAlbum(UUID tripId, UUID albumId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        MediaAlbum album = albumRepository.findByIdAndTripId(albumId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Album not found"));
        if (!album.getCreatedBy().getId().equals(userId)) {
            TripParticipant participant = participantRepository.findByTripIdAndUserId(tripId, userId)
                    .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED));
            if (participant.getRole() != com.tripsync.trip.ParticipantRole.CREATOR &&
                participant.getRole() != com.tripsync.trip.ParticipantRole.ORGANIZER) {
                throw new TripSyncException(ErrorCode.ACCESS_DENIED);
            }
        }
        albumRepository.delete(album);
    }

    @Transactional
    public MediaResponse assignAlbum(UUID tripId, UUID mediaId, UUID userId, UUID albumId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        Media media = mediaRepository.findByIdAndTripId(mediaId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND));
        if (albumId == null) {
            media.setAlbum(null);
        } else {
            media.setAlbum(albumRepository.findByIdAndTripId(albumId, tripId)
                    .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Album not found")));
        }
        return toResponse(mediaRepository.save(media), userId);
    }

    @Transactional
    public MediaResponse linkActivity(UUID tripId, UUID mediaId, UUID userId, UUID activityId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        Media media = mediaRepository.findByIdAndTripId(mediaId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND));
        if (activityId == null) {
            media.setActivity(null);
        } else {
            var activity = activityRepository.findById(activityId)
                    .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Activity not found"));
            if (activity.getDay() == null || activity.getDay().getItinerary() == null
                    || activity.getDay().getItinerary().getTrip() == null
                    || !tripId.equals(activity.getDay().getItinerary().getTrip().getId())) {
                throw new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Activity not found in this trip");
            }
            media.setActivity(activity);
        }
        return toResponse(mediaRepository.save(media), userId);
    }

    // ============================================
    // REACTIONS
    // ============================================

    public List<ReactionSummaryView> getReactions(UUID tripId, UUID mediaId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        mediaRepository.findByIdAndTripId(mediaId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND));
        Map<String, long[]> counts = new LinkedHashMap<>();
        for (MediaReaction r : reactionRepository.findByMediaId(mediaId)) {
            long[] agg = counts.computeIfAbsent(r.getEmoji(), k -> new long[]{0L, 0L});
            agg[0]++;
            if (r.getUser() != null && r.getUser().getId().equals(userId)) agg[1] = 1L;
        }
        return counts.entrySet().stream()
                .map(e -> new ReactionSummaryView(e.getKey(), e.getValue()[0], e.getValue()[1] == 1L))
                .toList();
    }

    private Map<String, Long> reactionCounts(UUID mediaId) {
        Map<String, Long> counts = new HashMap<>();
        if (mediaId == null) return counts;
        for (MediaReaction r : reactionRepository.findByMediaId(mediaId)) counts.merge(r.getEmoji(), 1L, Long::sum);
        return counts;
    }

    @Transactional
    public ReactionToggleResponse toggleReaction(UUID tripId, UUID mediaId, UUID userId, String emoji) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        Media media = mediaRepository.findByIdAndTripId(mediaId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND));
        if (emoji == null || emoji.isBlank() || emoji.length() > 16) {
            throw new TripSyncException(ErrorCode.INVALID_INPUT, "Invalid emoji reaction");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));
        var existing = reactionRepository.findByMediaIdAndUserIdAndEmoji(mediaId, userId, emoji);
        boolean reacted;
        if (existing.isPresent()) {
            reactionRepository.delete(existing.get());
            reacted = false;
        } else {
            reactionRepository.save(MediaReaction.builder().media(media).user(user).emoji(emoji).build());
            reacted = true;
        }
        Map<String, Long> counts = new HashMap<>();
        for (MediaReaction r : reactionRepository.findByMediaId(mediaId)) counts.merge(r.getEmoji(), 1L, Long::sum);
        return new ReactionToggleResponse(emoji, reacted, reacted, counts.getOrDefault(emoji, 0L), counts);
    }

    @Transactional
    public AlbumView updateAlbum(UUID tripId, UUID albumId, UUID userId, AlbumRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        MediaAlbum album = albumRepository.findByIdAndTripId(albumId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Album not found"));
        if (request.name() != null && !request.name().isBlank()) album.setName(request.name());
        if (request.description() != null) album.setDescription(request.description());
        return toAlbumView(albumRepository.save(album));
    }

    @Transactional
    public MediaResponse patchMedia(UUID tripId, UUID mediaId, UUID userId, Map<String, Object> patch) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);
        Media media = mediaRepository.findByIdAndTripId(mediaId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND));
        if (patch != null) {
            if (patch.containsKey("caption")) {
                Object v = patch.get("caption");
                media.setCaption(v != null ? v.toString() : null);
            }
            if (patch.containsKey("albumId")) {
                Object v = patch.get("albumId");
                if (v == null) {
                    media.setAlbum(null);
                } else {
                    media.setAlbum(albumRepository.findByIdAndTripId(UUID.fromString(v.toString()), tripId)
                            .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Album not found")));
                }
            }
            if (patch.containsKey("activityId")) {
                Object v = patch.get("activityId");
                if (v == null) {
                    media.setActivity(null);
                } else {
                    media.setActivity(activityRepository.findById(UUID.fromString(v.toString()))
                            .orElseThrow(() -> new TripSyncException(ErrorCode.RESOURCE_NOT_FOUND, "Activity not found")));
                }
            }
        }
        return toResponse(mediaRepository.save(media), userId);
    }

    private AlbumView toAlbumView(MediaAlbum a) {
        return new AlbumView(a.getId(), a.getTrip().getId(), a.getName(), a.getDescription(),
                a.getCreatedBy() != null ? a.getCreatedBy().getId() : null,
                a.getCreatedBy() != null ? a.getCreatedBy().getFullName() : null,
                a.getCreatedAt(), a.getUpdatedAt());
    }

    // ============================================
    // LIKES
    // ============================================

    @Transactional
    public LikeResponse toggleLike(UUID tripId, UUID mediaId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Media media = mediaRepository.findByIdAndTripId(mediaId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));

        Optional<MediaLike> existingLike = likeRepository.findByMediaIdAndUserId(mediaId, userId);

        if (existingLike.isPresent()) {
            // Unlike
            likeRepository.deleteByMediaIdAndUserId(mediaId, userId);
            media.setLikesCount(Math.max(0, media.getLikesCount() - 1));
            mediaRepository.save(media);

            // Activity feed
            createActivityFeed(tripId, userId, ActivityType.MEDIA_LIKE,
                    String.format("%s unliked a media", user.getFullName()),
                    "MEDIA", mediaId, Map.of("action", "unlike"));

            return new LikeResponse(false, media.getLikesCount());
        } else {
            // Like
            MediaLike like = MediaLike.builder()
                    .media(media)
                    .user(user)
                    .build();
            likeRepository.save(like);
            media.setLikesCount(media.getLikesCount() + 1);
            mediaRepository.save(media);

            // Activity feed
            createActivityFeed(tripId, userId, ActivityType.MEDIA_LIKE,
                    String.format("%s liked a media", user.getFullName()),
                    "MEDIA", mediaId, Map.of("action", "like"));

            return new LikeResponse(true, media.getLikesCount());
        }
    }

    // ============================================
    // COMMENTS
    // ============================================

    public PageResponse<MediaCommentResponse> getComments(UUID tripId, UUID mediaId, UUID userId, Pageable pageable) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Media media = mediaRepository.findByIdAndTripId(mediaId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND));

        Page<MediaComment> commentsPage = commentRepository.findTopLevelByMediaId(mediaId, pageable);
        return PageResponse.of(commentsPage.map(c -> toCommentResponse(c, userId)));
    }

    @Transactional
    public MediaCommentResponse addComment(UUID tripId, UUID mediaId, UUID userId, MediaCommentCreateRequest request) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Media media = mediaRepository.findByIdAndTripId(mediaId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.USER_NOT_FOUND));

        MediaComment comment = MediaComment.builder()
                .media(media)
                .user(user)
                .content(request.content())
                .parentCommentId(request.parentCommentId())
                .build();

        comment = commentRepository.save(comment);
        media.setCommentsCount(media.getCommentsCount() + 1);
        mediaRepository.save(media);

        // Activity feed
        createActivityFeed(tripId, userId, ActivityType.MEDIA_COMMENT,
                String.format("%s commented on a media", user.getFullName()),
                "MEDIA", mediaId, Map.of("commentId", comment.getId()));

        return toCommentResponse(comment, userId);
    }

    @Transactional
    public void deleteComment(UUID tripId, UUID mediaId, UUID commentId, UUID userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        MediaComment comment = commentRepository.findByIdAndMediaId(commentId, mediaId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND, "Comment not found"));

        // Only comment author or trip organizer can delete
        if (!comment.getUser().getId().equals(userId)) {
            TripParticipant participant = participantRepository.findByTripIdAndUserId(tripId, userId)
                    .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED));
            if (participant.getRole() != com.tripsync.trip.ParticipantRole.CREATOR &&
                participant.getRole() != com.tripsync.trip.ParticipantRole.ORGANIZER) {
                throw new TripSyncException(ErrorCode.ACCESS_DENIED);
            }
        }

        comment.setDeletedAt(OffsetDateTime.now());
        commentRepository.save(comment);

        Media media = mediaRepository.findByIdAndTripId(mediaId, tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.MEDIA_NOT_FOUND));
        media.setCommentsCount(Math.max(0, media.getCommentsCount() - 1));
        mediaRepository.save(media);

        log.info("Comment deleted: {} by user {}", commentId, userId);
    }

    // ============================================
    // ACTIVITY FEED
    // ============================================

    public PageResponse<ActivityFeedResponse> getActivityFeed(UUID tripId, UUID userId, Pageable pageable, List<ActivityType> types) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new TripSyncException(ErrorCode.TRIP_NOT_FOUND));
        checkTripAccess(trip, userId);

        Page<ActivityFeed> feedPage;
        if (types != null && !types.isEmpty()) {
            feedPage = activityFeedRepository.findByTripIdAndTypes(tripId, types, pageable);
        } else {
            feedPage = activityFeedRepository.findByTripId(tripId, pageable);
        }

        return PageResponse.of(feedPage.map(this::toActivityFeedResponse));
    }

    // ============================================
    // HELPER METHODS
    // ============================================

    private void validateFile(String contentType, long fileSize) {
        if (!ALLOWED_TYPES.contains(contentType.toLowerCase())) {
            throw new TripSyncException(ErrorCode.FILE_TYPE_NOT_ALLOWED, "File type not allowed: " + contentType);
        }
        if (fileSize > MAX_FILE_SIZE) {
            throw new TripSyncException(ErrorCode.FILE_TOO_LARGE, "File size exceeds 50MB limit");
        }
    }

    private String generateObjectKey(UUID tripId, UUID userId, String fileName) {
        String ext = "";
        int dotIndex = fileName.lastIndexOf('.');
        if (dotIndex > 0) {
            ext = fileName.substring(dotIndex);
        }
        return String.format("trips/%s/users/%s/%s%s", tripId, userId, UUID.randomUUID(), ext);
    }

    private String generatePresignedUrl(String key, String contentType) {
        PutObjectRequest putRequest = PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType(contentType)
                .build();

        PutObjectPresignRequest presignRequest = PutObjectPresignRequest.builder()
                .signatureDuration(Duration.ofMinutes(15))
                .putObjectRequest(putRequest)
                .build();

        return s3Presigner.presignPutObject(presignRequest).url().toString();
    }

    private String getPublicUrl(String key) {
        if (endpoint != null && !endpoint.isBlank()) {
            return String.format("%s/%s/%s", endpoint, bucket, key);
        }
        return String.format("https://%s.s3.%s.amazonaws.com/%s", bucket, region, key);
    }

    private void deleteFromS3(String fileUrl) {
        // Extract key from URL and delete
        String key = extractKeyFromUrl(fileUrl);
        if (key != null) {
            s3Client.deleteObject(b -> b.bucket(bucket).key(key));
        }
    }

    private String extractKeyFromUrl(String url) {
        try {
            java.net.URL u = new java.net.URL(url);
            String path = u.getPath();
            if (path.startsWith("/")) path = path.substring(1);
            // Remove bucket prefix if present
            if (path.startsWith(bucket + "/")) {
                path = path.substring(bucket.length() + 1);
            }
            return path;
        } catch (Exception e) {
            return null;
        }
    }

    private String getMediaTypeLabel(String mimeType) {
        if (mimeType.startsWith("image/")) return "photo";
        if (mimeType.startsWith("video/")) return "video";
        return "file";
    }

    private void checkTripAccess(Trip trip, UUID userId) {
        if (!trip.getCreator().getId().equals(userId) &&
            !participantRepository.existsByTripIdAndUserIdAndIsActiveTrue(trip.getId(), userId)) {
            throw new TripSyncException(ErrorCode.TRIP_ACCESS_DENIED);
        }
    }

    private void createActivityFeed(UUID tripId, UUID userId, ActivityType type, String message,
                                    String referenceType, UUID referenceId, Map<String, Object> metadata) {
        Trip trip = tripRepository.findById(tripId).orElse(null);
        User user = userRepository.findById(userId).orElse(null);
        if (trip == null || user == null) return;

        String metadataJson;
        try {
            metadataJson = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(metadata);
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            throw new IllegalArgumentException("Unable to serialize activity metadata", e);
        }
        ActivityFeed feed = ActivityFeed.builder()
                .trip(trip)
                .user(user)
                .type(type)
                .message(message)
                .referenceType(referenceType)
                .referenceId(referenceId)
                .metadataJson(metadataJson)
                .build();
        activityFeedRepository.save(feed);
    }

    private MediaResponse toResponse(Media media, UUID currentUserId) {
        boolean liked = false;
        if (currentUserId != null) {
            liked = likeRepository.findByMediaIdAndUserId(media.getId(), currentUserId).isPresent();
        }

        return MediaResponse.builder()
                .id(media.getId())
                .tripId(media.getTrip().getId())
                .uploadedById(media.getUploadedBy().getId())
                .uploadedByName(media.getUploadedBy().getFullName())
                .uploadedByAvatar(media.getUploadedBy().getAvatarUrl())
                .fileUrl(media.getFileUrl())
                .thumbnailUrl(media.getThumbnailUrl())
                .fileType(media.getFileType())
                .fileSize(media.getFileSize())
                .caption(media.getCaption())
                .takenAt(media.getTakenAt())
                .latitude(media.getLatitude())
                .longitude(media.getLongitude())
                .likesCount(media.getLikesCount())
                .commentsCount(media.getCommentsCount())
                .liked(liked)
                .createdAt(media.getCreatedAt())
                .updatedAt(media.getUpdatedAt())
                .albumId(media.getAlbum() != null ? media.getAlbum().getId() : null)
                .albumName(media.getAlbum() != null ? media.getAlbum().getName() : null)
                .activityId(media.getActivity() != null ? media.getActivity().getId() : null)
                .reactionCounts(reactionCounts(media.getId()))
                .build();
    }

    private MediaCommentResponse toCommentResponse(MediaComment comment, UUID currentUserId) {
        return MediaCommentResponse.builder()
                .id(comment.getId())
                .mediaId(comment.getMedia().getId())
                .userId(comment.getUser().getId())
                .userName(comment.getUser().getFullName())
                .userAvatar(comment.getUser().getAvatarUrl())
                .content(comment.getContent())
                .parentCommentId(comment.getParentCommentId())
                .createdAt(comment.getCreatedAt())
                .updatedAt(comment.getUpdatedAt())
                .build();
    }

    private ActivityFeedResponse toActivityFeedResponse(ActivityFeed feed) {
        return ActivityFeedResponse.builder()
                .id(feed.getId())
                .tripId(feed.getTrip().getId())
                .userId(feed.getUser().getId())
                .userName(feed.getUser().getFullName())
                .userAvatar(feed.getUser().getAvatarUrl())
                .type(feed.getType())
                .message(feed.getMessage())
                .referenceType(feed.getReferenceType())
                .referenceId(feed.getReferenceId())
                .metadataJson(feed.getMetadataJson())
                .createdAt(feed.getCreatedAt())
                .build();
    }

    // ============================================
    // REQUEST/RESPONSE CLASSES
    // ============================================

    public record MediaUploadResponse(
        String uploadUrl,
        String fileUrl,
        UUID mediaId
    ) {}

    public record MediaConfirmRequest(
        String fileUrl,
        String thumbnailUrl,
        String fileType,
        Long fileSize,
        String caption,
        OffsetDateTime takenAt,
        Double latitude,
        Double longitude
    ) {}

    public record MediaUpdateRequest(
        String caption
    ) {}

    public record MediaCommentCreateRequest(
        String content,
        UUID parentCommentId
    ) {}

    @Builder
    public record MediaResponse(
        UUID id,
        UUID tripId,
        UUID uploadedById,
        String uploadedByName,
        String uploadedByAvatar,
        String fileUrl,
        String thumbnailUrl,
        String fileType,
        Long fileSize,
        String caption,
        OffsetDateTime takenAt,
        Double latitude,
        Double longitude,
        Integer likesCount,
        Integer commentsCount,
        Boolean liked,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt,
        UUID albumId,
        String albumName,
        UUID activityId,
        Map<String, Long> reactionCounts
    ) {}

    @Builder
    public record MediaCommentResponse(
        UUID id,
        UUID mediaId,
        UUID userId,
        String userName,
        String userAvatar,
        String content,
        UUID parentCommentId,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
    ) {}

    public record LikeResponse(
        Boolean liked,
        Integer likesCount
    ) {}

    public record AlbumRequest(String name, String description) {}

    public record AlbumView(UUID id, UUID tripId, String name, String description,
                            UUID createdById, String createdByName,
                            OffsetDateTime createdAt, OffsetDateTime updatedAt) {}

    public record ReactionRequest(String emoji) {}

    public record ReactionToggleRequest(String emoji) {}

    public record ReactionView(UUID id, UUID mediaId, UUID userId, String userName, String emoji, OffsetDateTime createdAt) {}

    public record ReactionToggleResponse(String emoji, boolean reacted, boolean userReacted, long count, Map<String, Long> countsByEmoji) {}

    public record ReactionSummaryView(String emoji, long count, boolean userReacted) {}

    public record AssignAlbumRequest(UUID albumId) {}

    public record LinkActivityRequest(UUID activityId) {}

    public record DownloadUrlResponse(String url, OffsetDateTime expiresAt) {}

    @Builder
    public record ActivityFeedResponse(
        UUID id,
        UUID tripId,
        UUID userId,
        String userName,
        String userAvatar,
        ActivityType type,
        String message,
        String referenceType,
        UUID referenceId,
        String metadataJson,
        OffsetDateTime createdAt
    ) {}
}