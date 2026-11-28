import { api } from './api';
import type { 
  ParticipantBalance, SettlementSuggestion, SettlementEngineResult,
  Settlement, SettlementCreateRequest, SettlementConfirmRequest,
  Payment, PaymentCreateRequest, PaymentVerifyRequest,
  UpiIntentRequest, UpiIntentResponse,
  PageResponse
} from '@/types';

export const settlementApi = {
  // Balances & Optimization
  async getBalances(tripId: string): Promise<SettlementEngineResult> {
    const response = await api.get<SettlementEngineResult>(`/trips/${tripId}/settlements/balances`);
    return response.data;
  },

  // Settlements
  async getSettlements(tripId: string, params?: { page?: number; size?: number }): Promise<PageResponse<Settlement>> {
    const response = await api.get<PageResponse<Settlement>>(`/trips/${tripId}/settlements`, { params });
    return response.data;
  },

  async createSettlement(tripId: string, data: SettlementCreateRequest): Promise<Settlement> {
    const response = await api.post<Settlement>(`/trips/${tripId}/settlements`, data);
    return response.data;
  },

  async confirmSettlement(tripId: string, settlementId: string, data: SettlementConfirmRequest): Promise<Settlement> {
    const response = await api.post<Settlement>(`/trips/${tripId}/settlements/${settlementId}/confirm`, data);
    return response.data;
  },

  async cancelSettlement(tripId: string, settlementId: string): Promise<void> {
    await api.post(`/trips/${tripId}/settlements/${settlementId}/cancel`);
  },

  // Payments
  async getPayments(tripId: string, params?: { page?: number; size?: number }): Promise<PageResponse<Payment>> {
    const response = await api.get<PageResponse<Payment>>(`/trips/${tripId}/settlements/payments`, { params });
    return response.data;
  },

  async recordPayment(tripId: string, data: PaymentCreateRequest): Promise<Payment> {
    const response = await api.post<Payment>(`/trips/${tripId}/settlements/payments`, data);
    return response.data;
  },

  async verifyPayment(tripId: string, paymentId: string, data: PaymentVerifyRequest): Promise<Payment> {
    const response = await api.post<Payment>(`/trips/${tripId}/settlements/payments/${paymentId}/verify`, data);
    return response.data;
  },

  // UPI Intent
  async generateUpiIntent(tripId: string, data: UpiIntentRequest): Promise<UpiIntentResponse> {
    const response = await api.post<UpiIntentResponse>(`/trips/${tripId}/settlements/upi-intent`, data);
    return response.data;
  },
};