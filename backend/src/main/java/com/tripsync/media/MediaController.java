package com.tripsync.media;

import com.tripsync.auth.UserPrincipal;
import com.tripsync.common.ApiResponse;
import com.tripsync.common.PageResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/trips/{tripId}/media")
@RequiredArgsConstructor
public class MediaController {

    private final MediaService mediaService;

    // ============================================
    // UPLOAD
    // ============================================

    @PostMapping("/upload-url")
    public ResponseEntity<ApiResponse<MediaService.MediaUploadResponse>> createUploadUrl(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam String fileName,
            @RequestParam String contentType,
            @RequestParam long fileSize
    ) {
        MediaService.MediaUploadResponse response = mediaService.createUploadUrl(
                tripId, principal.getUserId(), fileName, contentType, fileSize
        );
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<MediaService.MediaResponse>> confirmUpload(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody MediaService.MediaConfirmRequest request
    ) {
        MediaService.MediaResponse response = mediaService.confirmUpload(tripId, principal.getUserId(), request);
        return ResponseEntity.status(201).body(ApiResponse.success(response, "Media uploaded successfully"));
    }

    // ============================================
    // MEDIA CRUD
    // ============================================

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<MediaService.MediaResponse>>> getMedia(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable
    ) {
        PageResponse<MediaService.MediaResponse> response = mediaService.getMedia(tripId, principal.getUserId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{mediaId}")
    public ResponseEntity<ApiResponse<MediaService.MediaResponse>> getMediaById(
            @PathVariable UUID tripId,
            @PathVariable UUID mediaId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        MediaService.MediaResponse response = mediaService.getMediaById(tripId, mediaId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PutMapping("/{mediaId}")
    public ResponseEntity<ApiResponse<MediaService.MediaResponse>> updateMedia(
            @PathVariable UUID tripId,
            @PathVariable UUID mediaId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody MediaService.MediaUpdateRequest request
    ) {
        MediaService.MediaResponse response = mediaService.updateMedia(tripId, mediaId, principal.getUserId(), request);
        return ResponseEntity.ok(ApiResponse.success(response, "Media updated"));
    }

    @DeleteMapping("/{mediaId}")
    public ResponseEntity<ApiResponse<Void>> deleteMedia(
            @PathVariable UUID tripId,
            @PathVariable UUID mediaId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        mediaService.deleteMedia(tripId, mediaId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "Media deleted"));
    }

    // ============================================
    // LIKES
    // ============================================

    @PostMapping("/{mediaId}/like")
    public ResponseEntity<ApiResponse<MediaService.LikeResponse>> toggleLike(
            @PathVariable UUID tripId,
            @PathVariable UUID mediaId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        MediaService.LikeResponse response = mediaService.toggleLike(tripId, mediaId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    // ============================================
    // COMMENTS
    // ============================================

    @GetMapping("/{mediaId}/comments")
    public ResponseEntity<ApiResponse<PageResponse<MediaService.MediaCommentResponse>>> getComments(
            @PathVariable UUID tripId,
            @PathVariable UUID mediaId,
            @AuthenticationPrincipal UserPrincipal principal,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        PageResponse<MediaService.MediaCommentResponse> response = mediaService.getComments(tripId, mediaId, principal.getUserId(), pageable);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/{mediaId}/comments")
    public ResponseEntity<ApiResponse<MediaService.MediaCommentResponse>> addComment(
            @PathVariable UUID tripId,
            @PathVariable UUID mediaId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody MediaService.MediaCommentCreateRequest request
    ) {
        MediaService.MediaCommentResponse response = mediaService.addComment(tripId, mediaId, principal.getUserId(), request);
        return ResponseEntity.status(201).body(ApiResponse.success(response, "Comment added"));
    }

    @DeleteMapping("/{mediaId}/comments/{commentId}")
    public ResponseEntity<ApiResponse<Void>> deleteComment(
            @PathVariable UUID tripId,
            @PathVariable UUID mediaId,
            @PathVariable UUID commentId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        mediaService.deleteComment(tripId, mediaId, commentId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "Comment deleted"));
    }

    // ============================================
    // ACTIVITY FEED
    // ============================================

    @GetMapping("/activity-feed")
    public ResponseEntity<ApiResponse<PageResponse<MediaService.ActivityFeedResponse>>> getActivityFeed(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @PageableDefault(size = 30, sort = "createdAt") Pageable pageable,
            @RequestParam(required = false) List<ActivityType> types
    ) {
        PageResponse<MediaService.ActivityFeedResponse> response = mediaService.getActivityFeed(tripId, principal.getUserId(), pageable, types);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    // ============================================
    // ALBUMS
    // ============================================

    @GetMapping("/albums")
    public ResponseEntity<ApiResponse<List<MediaService.AlbumView>>> getAlbums(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(mediaService.listAlbums(tripId, principal.getUserId())));
    }

    @PostMapping("/albums")
    public ResponseEntity<ApiResponse<MediaService.AlbumView>> createAlbum(
            @PathVariable UUID tripId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody MediaService.AlbumRequest request) {
        return ResponseEntity.status(201).body(ApiResponse.success(
                mediaService.createAlbum(tripId, principal.getUserId(), request), "Album created"));
    }

    @PatchMapping("/albums/{albumId}")
    public ResponseEntity<ApiResponse<MediaService.AlbumView>> updateAlbum(
            @PathVariable UUID tripId, @PathVariable UUID albumId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody MediaService.AlbumRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                mediaService.updateAlbum(tripId, albumId, principal.getUserId(), request), "Album updated"));
    }

    @DeleteMapping("/albums/{albumId}")
    public ResponseEntity<ApiResponse<Void>> deleteAlbum(
            @PathVariable UUID tripId, @PathVariable UUID albumId,
            @AuthenticationPrincipal UserPrincipal principal) {
        mediaService.deleteAlbum(tripId, albumId, principal.getUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "Album deleted"));
    }

    @PatchMapping("/{mediaId}/album")
    public ResponseEntity<ApiResponse<MediaService.MediaResponse>> assignAlbum(
            @PathVariable UUID tripId, @PathVariable UUID mediaId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody MediaService.AssignAlbumRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                mediaService.assignAlbum(tripId, mediaId, principal.getUserId(), request.albumId()), "Media assigned to album"));
    }

    @PatchMapping("/{mediaId}/activity")
    public ResponseEntity<ApiResponse<MediaService.MediaResponse>> linkActivity(
            @PathVariable UUID tripId, @PathVariable UUID mediaId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody MediaService.LinkActivityRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                mediaService.linkActivity(tripId, mediaId, principal.getUserId(), request.activityId()), "Media linked to activity"));
    }

    @PatchMapping("/{mediaId}")
    public ResponseEntity<ApiResponse<MediaService.MediaResponse>> patchMedia(
            @PathVariable UUID tripId, @PathVariable UUID mediaId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody java.util.Map<String, Object> patch) {
        return ResponseEntity.ok(ApiResponse.success(
                mediaService.patchMedia(tripId, mediaId, principal.getUserId(), patch), "Media updated"));
    }

    // ============================================
    // REACTIONS & DOWNLOAD
    // ============================================

    @GetMapping("/{mediaId}/reactions")
    public ResponseEntity<ApiResponse<List<MediaService.ReactionSummaryView>>> getReactions(
            @PathVariable UUID tripId, @PathVariable UUID mediaId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(
                mediaService.getReactions(tripId, mediaId, principal.getUserId())));
    }

    @PostMapping("/{mediaId}/reactions")
    public ResponseEntity<ApiResponse<MediaService.ReactionToggleResponse>> toggleReaction(
            @PathVariable UUID tripId, @PathVariable UUID mediaId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody MediaService.ReactionRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                mediaService.toggleReaction(tripId, mediaId, principal.getUserId(), request.emoji())));
    }

    @GetMapping("/{mediaId}/download-url")
    public ResponseEntity<ApiResponse<MediaService.DownloadUrlResponse>> getDownloadUrl(
            @PathVariable UUID tripId, @PathVariable UUID mediaId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(
                mediaService.getDownloadUrl(tripId, mediaId, principal.getUserId())));
    }
}