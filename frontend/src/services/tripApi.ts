import { api } from './api';
import type { 
  Trip, TripCreateRequest, TripUpdateRequest, TripSummary, TripDashboardSummary,
  TripParticipant, ParticipantRole, ParticipantRoleUpdateRequest,
  TripInvitation, InvitationCreateRequest, InvitationAcceptRequest,
  Family, FamilyCreateRequest, FamilyUpdateRequest, FamilyMemberAddRequest,
  PaginatedResponse, PageResponse
} from '@/types';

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

  async addFamilyMember(tripId: string, familyId: string, data: FamilyMemberAddRequest): Promise<any> {
    const response = await api.post(`/v1/trips/${tripId}/families/${familyId}/members`, data);
    return response.data;
  },

  async removeFamilyMember(tripId: string, familyId: string, memberUserId: string): Promise<void> {
    await api.delete(`/v1/trips/${tripId}/families/${familyId}/members/${memberUserId}`);
  },
};