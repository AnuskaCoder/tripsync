import { api } from './api';
import type { User } from '@/types';

export interface UserSession {
  id: string;
  createdAt: string;
  expiresAt: string;
  revokedAt?: string | null;
  [key: string]: unknown;
}

export interface UserPreferences {
  locale?: string;
  timezone?: string;
  notificationPreferences?: Record<string, boolean> | Record<string, unknown>;
  currency?: string;
  dateFormat?: string;
  theme?: string;
  [key: string]: unknown;
}

export interface UpdateProfileRequest {
  fullName?: string;
  phone?: string;
  upiId?: string;
  avatarUrl?: string;
  locale?: string;
  timezone?: string;
  [key: string]: unknown;
}

export const userApi = {
  async uploadAvatar(file: File): Promise<{ avatarUrl: string }> {
    const formData = new FormData();
    formData.append('avatar', file);
    const response = await api.post<{ avatarUrl: string }>('/v1/users/me/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    const data = response.data as unknown;
    if (typeof data === 'string') {
      return { avatarUrl: data as string };
    }
    return response.data;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await api.post('/v1/users/me/change-password', { currentPassword, newPassword });
  },

  async getSessions(): Promise<UserSession[]> {
    const response = await api.get<UserSession[] | { content?: UserSession[] }>('/v1/users/me/sessions');
    const data = response.data as unknown;
    if (Array.isArray(data)) return data as UserSession[];
    const content = (data as { content?: UserSession[] })?.content;
    return Array.isArray(content) ? content : [];
  },

  async revokeSession(sessionId: string): Promise<void> {
    await api.delete(`/v1/users/me/sessions/${sessionId}`);
  },

  async revokeAllSessions(): Promise<void> {
    await api.post('/v1/users/me/sessions/revoke-all');
  },

  async getPreferences(): Promise<UserPreferences> {
    const response = await api.get<UserPreferences>('/v1/users/me/preferences');
    return response.data ?? {};
  },

  async updatePreferences(data: UserPreferences): Promise<UserPreferences> {
    const response = await api.patch<UserPreferences>('/v1/users/me/preferences', data);
    return response.data ?? data;
  },

  async updateProfile(data: UpdateProfileRequest): Promise<User> {
    const response = await api.patch<User>('/v1/users/me', data);
    return response.data;
  },

  async deactivateAccount(): Promise<void> {
    await api.delete('/v1/users/me');
  },
};
