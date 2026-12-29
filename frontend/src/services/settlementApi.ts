import { api } from './api';
import type {
  SettlementEngineResult,
  Settlement, SettlementCreateRequest, SettlementConfirmRequest,
  Payment, PaymentCreateRequest, PaymentVerifyRequest,
  UpiIntentRequest, UpiIntentResponse,
  PageResponse
} from '@/types';

export interface SettlementAuditEntry {
  id: string;
  settlementId?: string;
  paymentId?: string;
  entityType: string;
  fieldName: string;
  oldValue?: string;
  newValue?: string;
  changedById?: string;
  changedByName: string;
  changedAt: string;
}

export const settlementApi = {
  // Balances & Optimization
  async getBalances(tripId: string): Promise<SettlementEngineResult> {
    const response = await api.get<SettlementEngineResult>(`/v1/trips/${tripId}/settlements/balances`);
    return response.data;
  },

  // Settlements
  async getSettlements(tripId: string, params?: { page?: number; size?: number }): Promise<PageResponse<Settlement>> {
    const response = await api.get<PageResponse<Settlement>>(`/v1/trips/${tripId}/settlements`, { params });
    return response.data;
  },

  async createSettlement(tripId: string, data: SettlementCreateRequest): Promise<Settlement> {
    const response = await api.post<Settlement>(`/v1/trips/${tripId}/settlements`, data);
    return response.data;
  },

  async confirmSettlement(tripId: string, settlementId: string, data: SettlementConfirmRequest): Promise<Settlement> {
    const response = await api.post<Settlement>(`/v1/trips/${tripId}/settlements/${settlementId}/confirm`, data);
    return response.data;
  },

  async cancelSettlement(tripId: string, settlementId: string): Promise<void> {
    await api.post(`/v1/trips/${tripId}/settlements/${settlementId}/cancel`);
  },

  // Payments
  async getPayments(tripId: string, params?: { page?: number; size?: number }): Promise<PageResponse<Payment>> {
    const response = await api.get<PageResponse<Payment>>(`/v1/trips/${tripId}/settlements/payments`, { params });
    return response.data;
  },

  async recordPayment(tripId: string, data: PaymentCreateRequest): Promise<Payment> {
    const response = await api.post<Payment>(`/v1/trips/${tripId}/settlements/payments`, data);
    return response.data;
  },

  async verifyPayment(tripId: string, paymentId: string, data: PaymentVerifyRequest): Promise<Payment> {
    const response = await api.post<Payment>(`/v1/trips/${tripId}/settlements/payments/${paymentId}/verify`, data);
    return response.data;
  },

  // UPI Intent
  async generateUpiIntent(tripId: string, data: UpiIntentRequest): Promise<UpiIntentResponse> {
    const response = await api.post<UpiIntentResponse>(`/v1/trips/${tripId}/settlements/upi-intent`, data);
    return response.data;
  },

  async getHistory(tripId: string): Promise<SettlementAuditEntry[]> {
    const response = await api.get<SettlementAuditEntry[]>(`/v1/trips/${tripId}/settlements/history`);
    return response.data;
  },

  async sendReminder(tripId: string, targetUserId?: string): Promise<{ remindersSent: number }> {
    const response = await api.post<{ remindersSent: number }>(`/v1/trips/${tripId}/settlements/remind`, null, {
      params: targetUserId ? { targetUserId } : undefined,
    });
    return response.data;
  },

  async exportCsv(tripId: string): Promise<Blob> {
    const response = await api.get<Blob>(`/v1/trips/${tripId}/settlements/export`, {
      responseType: 'blob',
    });
    return response.data;
  },
};