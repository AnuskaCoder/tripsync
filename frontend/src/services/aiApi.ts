import { api } from './api';
import type {
  TripItinerary, ItineraryDay, ItineraryActivity,
  AiRecommendation, AiConversation, TripPreferences,
  AiChatResponse,
} from '@/types';

export interface ActivityPayload {
  title: string;
  description?: string;
  location?: string;
  startTime?: string;
  endTime?: string;
  estimatedCostMinor?: number;
  category?: string;
  priority?: number;
}

export interface ProgressDashboard {
  totalActivities: number;
  completedCount: number;
  inProgressCount: number;
  skippedCount: number;
  delayedCount: number;
  plannedCostMinor: number;
  actualCostMinor: number;
}

export const aiApi = {
  // Itinerary
  async generateItinerary(tripId: string, data: { baseItineraryId?: string; provider?: string; model?: string }): Promise<TripItinerary> {
    const response = await api.post<TripItinerary>(`/v1/trips/${tripId}/ai/itinerary/generate`, data);
    return response.data;
  },

  async getItineraries(tripId: string): Promise<TripItinerary[]> {
    const response = await api.get<TripItinerary[]>(`/v1/trips/${tripId}/ai/itinerary`);
    return response.data;
  },

  async getActiveItinerary(tripId: string): Promise<TripItinerary> {
    const response = await api.get<TripItinerary>(`/v1/trips/${tripId}/ai/itinerary/active`);
    return response.data;
  },

  async activateItinerary(tripId: string, itineraryId: string): Promise<TripItinerary> {
    const response = await api.put<TripItinerary>(`/v1/trips/${tripId}/ai/itinerary/${itineraryId}/activate`);
    return response.data;
  },

  // Expense Categorization
  async categorizeExpense(tripId: string, data: { title: string; description?: string; amountMinor: number; currency: string }): Promise<{ category: string }> {
    const response = await api.post<{ category: string }>(`/v1/trips/${tripId}/ai/categorize-expense`, data);
    return response.data;
  },

  // Recommendations
  async generateRecommendations(tripId: string): Promise<AiRecommendation[]> {
    const response = await api.post<AiRecommendation[]>(`/v1/trips/${tripId}/ai/recommendations/generate`);
    return response.data;
  },

  async getRecommendations(tripId: string, status?: string): Promise<AiRecommendation[]> {
    const response = await api.get<AiRecommendation[]>(`/v1/trips/${tripId}/ai/recommendations`, { 
      params: status ? { status } : {} 
    });
    return response.data;
  },

  async applyRecommendation(tripId: string, recommendationId: string): Promise<AiRecommendation> {
    const response = await api.post<AiRecommendation>(`/v1/trips/${tripId}/ai/recommendations/${recommendationId}/apply`);
    return response.data;
  },

  async dismissRecommendation(tripId: string, recommendationId: string): Promise<AiRecommendation> {
    const response = await api.post<AiRecommendation>(`/v1/trips/${tripId}/ai/recommendations/${recommendationId}/dismiss`);
    return response.data;
  },

  // Chat / Copilot
  async chat(tripId: string, message: string, conversationId?: string): Promise<AiChatResponse> {
    const response = await api.post<AiChatResponse>(`/v1/trips/${tripId}/ai/chat`, { message, conversationId });
    return response.data;
  },

  async getConversations(tripId: string): Promise<AiConversation[]> {
    const response = await api.get<AiConversation[]>(`/v1/trips/${tripId}/ai/conversations`);
    return response.data;
  },

  // Preferences
  async getPreferences(tripId: string): Promise<TripPreferences> {
    const response = await api.get<TripPreferences>(`/v1/trips/${tripId}/ai/preferences`);
    return response.data;
  },

  async updatePreferences(tripId: string, preferencesJson: Record<string, unknown>): Promise<TripPreferences> {
    const response = await api.put<TripPreferences>(`/v1/trips/${tripId}/ai/preferences`, { preferencesJson: JSON.stringify(preferencesJson) });
    return response.data;
  },

  async createManualItinerary(tripId: string, title?: string): Promise<TripItinerary> {
    const response = await api.post<TripItinerary>(`/v1/trips/${tripId}/ai/itinerary`, { title });
    return response.data;
  },

  async addActivity(tripId: string, itineraryId: string, dayId: string, data: ActivityPayload): Promise<ItineraryActivity> {
    const response = await api.post<ItineraryActivity>(`/v1/trips/${tripId}/ai/itinerary/${itineraryId}/days/${dayId}/activities`, data);
    return response.data;
  },

  async updateActivity(tripId: string, itineraryId: string, activityId: string, data: Partial<ActivityPayload>): Promise<ItineraryActivity> {
    const response = await api.put<ItineraryActivity>(`/v1/trips/${tripId}/ai/itinerary/${itineraryId}/activities/${activityId}`, data);
    return response.data;
  },

  async deleteActivity(tripId: string, itineraryId: string, activityId: string): Promise<void> {
    await api.delete(`/v1/trips/${tripId}/ai/itinerary/${itineraryId}/activities/${activityId}`);
  },

  async regenerateDay(tripId: string, itineraryId: string, dayId: string, request?: string): Promise<ItineraryDay> {
    const response = await api.post<ItineraryDay>(`/v1/trips/${tripId}/ai/itinerary/${itineraryId}/days/${dayId}/regenerate`, { request });
    return response.data;
  },

  async checkInActivity(tripId: string, activityId: string, notes?: string): Promise<unknown> {
    const response = await api.post(`/v1/trips/${tripId}/ai/activities/${activityId}/check-in`, { notes });
    return response.data;
  },

  async updateActivityProgress(tripId: string, activityId: string, status: string, notes?: string): Promise<unknown> {
    const response = await api.put(`/v1/trips/${tripId}/ai/activities/${activityId}/progress`, { status, notes });
    return response.data;
  },

  async getProgress(tripId: string): Promise<ProgressDashboard> {
    const response = await api.get<ProgressDashboard>(`/v1/trips/${tripId}/ai/progress`);
    return response.data;
  },

  async getDailySummary(tripId: string, dayNumber?: number): Promise<Record<string, unknown>> {
    const response = await api.get<Record<string, unknown>>(`/v1/trips/${tripId}/ai/daily-summary`, {
      params: dayNumber ? { dayNumber } : undefined,
    });
    return response.data;
  },
};