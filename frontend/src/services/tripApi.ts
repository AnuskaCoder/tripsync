import { api } from './api';
import type {
  Trip, TripCreateRequest, TripUpdateRequest, TripSummary, TripDashboardSummary,
  TripParticipant, ParticipantRole,
  TripInvitation, InvitationCreateRequest, InvitationAcceptRequest,
  Family, FamilyCreateRequest, FamilyUpdateRequest, FamilyMemberAddRequest,
  PageResponse
} from '@/types';

export interface TripAnnouncement {
  id: string;
  tripId: string;
  title: string;
  message: string;
  createdAt?: string;
  createdBy?: string;
  authorId?: string;
  authorName?: string;
  [key: string]: unknown;
}

export interface ShareTripResponse {
  shareToken: string;
  shareEnabled?: boolean;
  // Backend ShareView serialises as { enabled, shareToken }
  enabled?: boolean;
}

export const tripApi = {
  // Trips
  async createTrip(data: TripCreateRequest): Promise<Trip> {
    const response = await api.post<Trip>('/v1/trips', data);
    return response.data;
  },

  async getMyTrips(params?: { page?: number; size?: number; sortBy?: string; sortDir?: string }): Promise<PageResponse<TripSummary>> {
    const response = await api.get<PageResponse<TripSummary>>('/v1/trips', { params });
    return response.data;
  },

  async getCreatedTrips(params?: { page?: number; size?: number }): Promise<PageResponse<TripSummary>> {
    const response = await api.get<PageResponse<TripSummary>>('/v1/trips/created', { params });
    return response.data;
  },

  async getTrip(tripId: string): Promise<Trip> {
    const response = await api.get<Trip>(`/v1/trips/${tripId}`);
    return response.data;
  },

  async getTripDashboard(tripId: string): Promise<TripDashboardSummary> {
    const response = await api.get<TripDashboardSummary>(`/v1/trips/${tripId}/summary`);
    return response.data;
  },

  async updateTrip(tripId: string, data: TripUpdateRequest): Promise<Trip> {
    const response = await api.patch<Trip>(`/v1/trips/${tripId}`, data);
    return response.data;
  },

  async deleteTrip(tripId: string): Promise<void> {
    await api.delete(`/v1/trips/${tripId}`);
  },

  async updateTripStatus(tripId: string, status: string): Promise<Trip> {
    const response = await api.patch<Trip>(`/v1/trips/${tripId}/status`, null, { params: { status } });
    return response.data;
  },

  // Participants
  async getParticipants(tripId: string, params?: { page?: number; size?: number }): Promise<PageResponse<TripParticipant>> {
    const response = await api.get<PageResponse<TripParticipant>>(`/v1/trips/${tripId}/participants`, { params });
    return response.data;
  },

  async updateParticipantRole(tripId: string, participantUserId: string, role: ParticipantRole): Promise<TripParticipant> {
    const response = await api.patch<TripParticipant>(`/v1/trips/${tripId}/participants/${participantUserId}`, { role });
    return response.data;
  },

  async removeParticipant(tripId: string, participantUserId: string): Promise<void> {
    await api.delete(`/v1/trips/${tripId}/participants/${participantUserId}`);
  },

  // Invitations
  async createInvitation(tripId: string, data: InvitationCreateRequest): Promise<TripInvitation> {
    const response = await api.post<TripInvitation>(`/v1/trips/${tripId}/invitations`, data);
    return response.data;
  },

  async validateInvitation(token: string): Promise<TripInvitation> {
    const response = await api.get<TripInvitation>(`/v1/invitations/${token}`);
    return response.data;
  },

  async acceptInvitation(token: string, data: InvitationAcceptRequest): Promise<void> {
    await api.post(`/v1/invitations/${token}/accept`, data);
  },

  async declineInvitation(token: string): Promise<void> {
    await api.post(`/v1/invitations/${token}/decline`);
  },

  // Families
  async getFamilies(tripId: string): Promise<Family[]> {
    const response = await api.get<Family[]>(`/v1/trips/${tripId}/families`);
    return response.data;
  },

  async createFamily(tripId: string, data: FamilyCreateRequest): Promise<Family> {
    const response = await api.post<Family>(`/v1/trips/${tripId}/families`, data);
    return response.data;
  },

  async getFamily(tripId: string, familyId: string): Promise<Family> {
    const response = await api.get<Family>(`/v1/trips/${tripId}/families/${familyId}`);
    return response.data;
  },

  async updateFamily(tripId: string, familyId: string, data: FamilyUpdateRequest): Promise<Family> {
    const response = await api.patch<Family>(`/v1/trips/${tripId}/families/${familyId}`, data);
    return response.data;
  },

  async deleteFamily(tripId: string, familyId: string): Promise<void> {
    await api.delete(`/v1/trips/${tripId}/families/${familyId}`);
  },

  async addFamilyMember(tripId: string, familyId: string, data: FamilyMemberAddRequest): Promise<Record<string, unknown>> {
    const response = await api.post<Record<string, unknown>>(`/v1/trips/${tripId}/families/${familyId}/members`, data);
    return response.data;
  },

  async updateFamilyMember(tripId: string, familyId: string, memberUserId: string, data: { relation?: string; isAdult?: boolean; expenseWeight?: number }): Promise<Record<string, unknown>> {
    const response = await api.patch<Record<string, unknown>>(`/v1/trips/${tripId}/families/${familyId}/members/${memberUserId}`, data);
    return response.data;
  },
  async removeFamilyMember(tripId: string, familyId: string, memberUserId: string): Promise<void> {
    await api.delete(`/v1/trips/${tripId}/families/${familyId}/members/${memberUserId}`);
  },
  async getFamilySummary(tripId: string, familyId: string): Promise<Record<string, unknown>> {
    const response = await api.get<Record<string, unknown>>(`/v1/trips/${tripId}/families/${familyId}/summary`);
    return response.data;
  },
  async getFamilySummaries(tripId: string): Promise<Record<string, unknown>[]> {
    const response = await api.get<Record<string, unknown>[]>(`/v1/trips/${tripId}/families/summaries`);
    return response.data;
  },

  async duplicateTrip(tripId: string): Promise<Trip> {
    const response = await api.post<Trip>(`/v1/trips/${tripId}/duplicate`);
    return response.data;
  },

  async cancelTrip(tripId: string): Promise<Trip> {
    const response = await api.post<Trip>(`/v1/trips/${tripId}/cancel`);
    return response.data;
  },

  async getAnnouncements(tripId: string): Promise<TripAnnouncement[]> {
    const response = await api.get<TripAnnouncement[] | { content?: TripAnnouncement[] }>(`/v1/trips/${tripId}/announcements`);
    const data = response.data as unknown;
    if (Array.isArray(data)) return data as TripAnnouncement[];
    const content = (data as { content?: TripAnnouncement[] })?.content;
    return Array.isArray(content) ? content : [];
  },

  async createAnnouncement(tripId: string, data: { title: string; message: string }): Promise<TripAnnouncement> {
    const response = await api.post<TripAnnouncement>(`/v1/trips/${tripId}/announcements`, data);
    return response.data;
  },

  async setShareEnabled(tripId: string, enabled: boolean): Promise<ShareTripResponse> {
    const response = await api.patch<ShareTripResponse>(`/v1/trips/${tripId}/share`, { enabled });
    return response.data;
  },

  async getPublicTrip(token: string): Promise<unknown> {
    const response = await api.get(`/v1/public/trips/${token}`);
    return response.data;
  },

  async leaveTrip(tripId: string): Promise<void> {
    await api.delete(`/v1/trips/${tripId}/participants/me`);
  },
};