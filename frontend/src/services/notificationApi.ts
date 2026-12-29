import { api } from './api';
import type { PageResponse } from '@/types';

export interface AppNotification {
  id: string;
  userId: string;
  tripId?: string | null;
  type: string;
  title: string;
  message: string;
  referenceId?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface UnreadCountResponse {
  count: number;
}

export const notificationApi = {
  async getNotifications(params?: { page?: number; size?: number; unreadOnly?: boolean }): Promise<PageResponse<AppNotification>> {
    const response = await api.get<PageResponse<AppNotification>>('/v1/notifications', { params });
    return response.data;
  },

  async getUnreadCount(): Promise<number> {
    const response = await api.get<UnreadCountResponse>('/v1/notifications/unread-count');
    const data = response.data as unknown as { count?: number } | number;
    if (typeof data === 'number') return data;
    return data?.count ?? 0;
  },

  async markAsRead(id: string): Promise<void> {
    await api.patch(`/v1/notifications/${id}/read`);
  },

  async markAllRead(): Promise<void> {
    await api.patch('/v1/notifications/read-all');
  },
};
