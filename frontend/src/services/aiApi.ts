import { api } from './api';
import type { 
  TripItinerary, ItineraryDay, ItineraryActivity,
  AiRecommendation, AiConversation, TripPreferences,
  AiChatResponse,
  PageResponse
} from '@/types';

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

  async updatePreferences(tripId: string, preferencesJson: Record<string, any>): Promise<TripPreferences> {
    const response = await api.put<TripPreferences>(`/v1/trips/${tripId}/ai/preferences`, { preferencesJson });
    return response.data;
  },
};