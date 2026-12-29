import axios from 'axios';
import { api } from './api';
import type { 
  Media, MediaUploadResponse, MediaConfirmRequest, MediaUpdateRequest,
  MediaComment, MediaCommentCreateRequest,
  LikeResponse, ActivityFeed, ActivityType,
  PageResponse
} from '@/types';

export interface MediaAlbum {
  id: string;
  tripId: string;
  name: string;
  description?: string | null;
  [key: string]: unknown;
}

export interface MediaReaction {
  emoji: string;
  count: number;
  userReacted: boolean;
}

export interface MediaDownloadUrl {
  url: string;
  expiresAt: string;
}

export interface MediaUpdatePayload {
  caption?: string;
  albumId?: string | null;
  activityId?: string | null;
}

export const mediaApi = {
  // Upload
  async createUploadUrl(tripId: string, fileName: string, contentType: string, fileSize: number): Promise<MediaUploadResponse> {
    const response = await api.post<MediaUploadResponse>(`/v1/trips/${tripId}/media/upload-url`, null, {
      params: { fileName, contentType, fileSize }
    });
    return response.data;
  },

  async confirmUpload(tripId: string, data: MediaConfirmRequest): Promise<Media> {
    const response = await api.post<Media>(`/v1/trips/${tripId}/media`, data);
    return response.data;
  },

  async uploadFile(tripId: string, file: File, onProgress?: (progress: number) => void): Promise<Media> {
    // Step 1: Get upload URL
    const uploadResponse = await this.createUploadUrl(tripId, file.name, file.type, file.size);
    
    // Step 2: Upload to S3/MinIO directly
    await this.uploadToStorage(uploadResponse.uploadUrl, file, onProgress);
    
    // Step 3: Confirm upload
    return this.confirmUpload(tripId, {
      fileUrl: uploadResponse.fileUrl,
      thumbnailUrl: uploadResponse.fileUrl, // Will be replaced with actual thumbnail if generated
      fileType: file.type,
      fileSize: file.size,
      caption: '',
    });
  },

  async uploadToStorage(uploadUrl: string, file: File, onProgress?: (progress: number) => void): Promise<void> {
    await axios.put(uploadUrl, file, {
      headers: { 'Content-Type': file.type },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          onProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
        }
      },
    });
  },

  // Media CRUD
  async getMedia(tripId: string, params?: { page?: number; size?: number }): Promise<PageResponse<Media>> {
    const response = await api.get<PageResponse<Media>>(`/v1/trips/${tripId}/media`, { params });
    return response.data;
  },

  async getMediaById(tripId: string, mediaId: string): Promise<Media> {
    const response = await api.get<Media>(`/v1/trips/${tripId}/media/${mediaId}`);
    return response.data;
  },

  async updateMedia(tripId: string, mediaId: string, data: MediaUpdateRequest | MediaUpdatePayload): Promise<Media> {
    try {
      const response = await api.patch<Media>(`/v1/trips/${tripId}/media/${mediaId}`, data);
      return response.data;
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 405 || status === 404) {
        const response = await api.put<Media>(`/v1/trips/${tripId}/media/${mediaId}`, data);
        return response.data;
      }
      throw error;
    }
  },

  // Albums
  async getAlbums(tripId: string): Promise<MediaAlbum[]> {
    const response = await api.get<MediaAlbum[] | PageResponse<MediaAlbum>>(`/v1/trips/${tripId}/media/albums`);
    const data = response.data as unknown;
    if (Array.isArray(data)) return data as MediaAlbum[];
    const content = (data as { content?: MediaAlbum[] })?.content;
    return Array.isArray(content) ? content : [];
  },

  async createAlbum(tripId: string, data: { name: string; description?: string }): Promise<MediaAlbum> {
    const response = await api.post<MediaAlbum>(`/v1/trips/${tripId}/media/albums`, data);
    return response.data;
  },

  async updateAlbum(tripId: string, albumId: string, data: { name: string; description?: string }): Promise<MediaAlbum> {
    const response = await api.patch<MediaAlbum>(`/v1/trips/${tripId}/media/albums/${albumId}`, data);
    return response.data;
  },

  async deleteAlbum(tripId: string, albumId: string): Promise<void> {
    await api.delete(`/v1/trips/${tripId}/media/albums/${albumId}`);
  },

  // Reactions & download
  async toggleReaction(tripId: string, mediaId: string, emoji: string): Promise<unknown> {
    const response = await api.post(`/v1/trips/${tripId}/media/${mediaId}/reactions`, { emoji });
    return response.data;
  },

  async getReactions(tripId: string, mediaId: string): Promise<MediaReaction[]> {
    const response = await api.get<MediaReaction[] | { content?: MediaReaction[] }>(`/v1/trips/${tripId}/media/${mediaId}/reactions`);
    const data = response.data as unknown;
    if (Array.isArray(data)) return data as MediaReaction[];
    const content = (data as { content?: MediaReaction[] })?.content;
    return Array.isArray(content) ? content : [];
  },

  async getDownloadUrl(tripId: string, mediaId: string): Promise<MediaDownloadUrl> {
    const response = await api.get<MediaDownloadUrl>(`/v1/trips/${tripId}/media/${mediaId}/download-url`);
    return response.data;
  },

  async deleteMedia(tripId: string, mediaId: string): Promise<void> {
    await api.delete(`/v1/trips/${tripId}/media/${mediaId}`);
  },

  // Likes
  async toggleLike(tripId: string, mediaId: string): Promise<LikeResponse> {
    const response = await api.post<LikeResponse>(`/v1/trips/${tripId}/media/${mediaId}/like`);
    return response.data;
  },

  // Comments
  async getComments(tripId: string, mediaId: string, params?: { page?: number; size?: number }): Promise<PageResponse<MediaComment>> {
    const response = await api.get<PageResponse<MediaComment>>(`/v1/trips/${tripId}/media/${mediaId}/comments`, { params });
    return response.data;
  },

  async addComment(tripId: string, mediaId: string, data: MediaCommentCreateRequest): Promise<MediaComment> {
    const response = await api.post<MediaComment>(`/v1/trips/${tripId}/media/${mediaId}/comments`, data);
    return response.data;
  },

  async deleteComment(tripId: string, mediaId: string, commentId: string): Promise<void> {
    await api.delete(`/v1/trips/${tripId}/media/${mediaId}/comments/${commentId}`);
  },

  // Activity Feed
  async getActivityFeed(tripId: string, params?: { page?: number; size?: number; types?: ActivityType[] }): Promise<PageResponse<ActivityFeed>> {
    const response = await api.get<PageResponse<ActivityFeed>>(`/v1/trips/${tripId}/media/activity-feed`, { 
      params: params?.types ? { ...params, types: params.types.join(',') } : params 
    });
    return response.data;
  },
};