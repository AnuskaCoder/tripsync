import { api } from './api';
import type {
  Expense, ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseCategory,
  ExpenseSplitRequest,
  ExpenseSplitValidationResult,
  PageResponse
} from '@/types';

export const expenseApi = {
  // Expenses
  async createExpense(tripId: string, data: ExpenseCreateRequest): Promise<Expense> {
    const response = await api.post<Expense>(`/v1/trips/${tripId}/expenses`, data);
    return response.data;
  },

  async getExpenses(tripId: string, params?: { page?: number; size?: number; sortBy?: string; sortDir?: string }): Promise<PageResponse<Expense>> {
    const response = await api.get<PageResponse<Expense>>(`/v1/trips/${tripId}/expenses`, { params });
    return response.data;
  },

  async getExpensesByDateRange(tripId: string, start: string, end: string): Promise<Expense[]> {
    const response = await api.get<Expense[]>(`/v1/trips/${tripId}/expenses/date-range`, { params: { start, end } });
    return response.data;
  },

  async getExpense(tripId: string, expenseId: string): Promise<Expense> {
    const response = await api.get<Expense>(`/v1/trips/${tripId}/expenses/${expenseId}`);
    return response.data;
  },

  async updateExpense(tripId: string, expenseId: string, data: ExpenseUpdateRequest): Promise<Expense> {
    const response = await api.put<Expense>(`/v1/trips/${tripId}/expenses/${expenseId}`, data);
    return response.data;
  },

  async deleteExpense(tripId: string, expenseId: string): Promise<void> {
    await api.delete(`/v1/trips/${tripId}/expenses/${expenseId}`);
  },

  // Splits
  async updateSplits(tripId: string, expenseId: string, splits: ExpenseSplitRequest[]): Promise<void> {
    await api.put(`/v1/trips/${tripId}/expenses/${expenseId}/splits`, splits);
  },

  async validateSplits(tripId: string, expenseId: string, splits: ExpenseSplitRequest[]): Promise<ExpenseSplitValidationResult> {
    const response = await api.post<ExpenseSplitValidationResult>(`/v1/trips/${tripId}/expenses/${expenseId}/splits/validate`, splits);
    return response.data;
  },

  // Categories
  async getCategories(tripId: string): Promise<ExpenseCategory[]> {
    const response = await api.get<ExpenseCategory[]>(`/v1/trips/${tripId}/expenses/categories`);
    return response.data;
  },
  async createCategory(tripId: string, data: { name: string; icon?: string; color?: string }): Promise<ExpenseCategory> {
    const response = await api.post<ExpenseCategory>(`/v1/trips/${tripId}/expenses/categories`, data);
    return response.data;
  },
  async searchExpenses(tripId: string, params?: { q?: string; categoryId?: string; paidById?: string; from?: string; to?: string; status?: string; page?: number; size?: number }): Promise<PageResponse<Expense>> {
    const response = await api.get<PageResponse<Expense>>(`/v1/trips/${tripId}/expenses/search`, { params });
    return response.data;
  },
  async getExpenseAudit(tripId: string, expenseId: string): Promise<PageResponse<Record<string, unknown>>> {
    const response = await api.get<PageResponse<Record<string, unknown>>>(`/v1/trips/${tripId}/expenses/${expenseId}/audit`);
    return response.data;
  },
  async checkDuplicates(tripId: string): Promise<Array<{ amountMinor: number; currency: string; expenseIds: string[]; titles: string[] }>> {
    const response = await api.get(`/v1/trips/${tripId}/expenses/duplicates`);
    return response.data;
  },
  async uploadReceipt(tripId: string, expenseId: string, file: File): Promise<Expense> {
    const form = new FormData();
    form.append('file', file);
    const response = await api.post<Expense>(`/v1/trips/${tripId}/expenses/${expenseId}/receipt`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
    return response.data;
  },
  async ocrReceipt(tripId: string, file: File): Promise<Record<string, unknown>> {
    const form = new FormData();
    form.append('file', file);
    const response = await api.post<Record<string, unknown>>(`/v1/trips/${tripId}/expenses/ocr`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
    return response.data;
  },
};