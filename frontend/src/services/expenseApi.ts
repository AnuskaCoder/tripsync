import { api } from './api';
import type { 
  Expense, ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseCategory,
  ExpenseSplit, ExpenseSplitRequest, ExpenseSplitsBulkRequest,
  ExpenseSplitValidationResult,
  PageResponse
} from '@/types';

export const expenseApi = {
  // Expenses
  async createExpense(tripId: string, data: ExpenseCreateRequest): Promise<Expense> {
    const response = await api.post<Expense>(`/trips/${tripId}/expenses`, data);
    return response.data;
  },

  async getExpenses(tripId: string, params?: { page?: number; size?: number; sortBy?: string; sortDir?: string }): Promise<PageResponse<Expense>> {
    const response = await api.get<PageResponse<Expense>>(`/trips/${tripId}/expenses`, { params });
    return response.data;
  },

  async getExpensesByDateRange(tripId: string, start: string, end: string): Promise<Expense[]> {
    const response = await api.get<Expense[]>(`/trips/${tripId}/expenses/date-range`, { params: { start, end } });
    return response.data;
  },

  async getExpense(tripId: string, expenseId: string): Promise<Expense> {
    const response = await api.get<Expense>(`/trips/${tripId}/expenses/${expenseId}`);
    return response.data;
  },

  async updateExpense(tripId: string, expenseId: string, data: ExpenseUpdateRequest): Promise<Expense> {
    const response = await api.put<Expense>(`/trips/${tripId}/expenses/${expenseId}`, data);
    return response.data;
  },

  async deleteExpense(tripId: string, expenseId: string): Promise<void> {
    await api.delete(`/trips/${tripId}/expenses/${expenseId}`);
  },

  // Splits
  async updateSplits(tripId: string, expenseId: string, splits: ExpenseSplitRequest[]): Promise<void> {
    await api.put(`/trips/${tripId}/expenses/${expenseId}/splits`, splits);
  },

  async validateSplits(tripId: string, expenseId: string, splits: ExpenseSplitRequest[]): Promise<ExpenseSplitValidationResult> {
    const response = await api.post<ExpenseSplitValidationResult>(`/trips/${tripId}/expenses/${expenseId}/splits/validate`, splits);
    return response.data;
  },

  // Categories
  async getCategories(): Promise<ExpenseCategory[]> {
    const response = await api.get<ExpenseCategory[]>('/trips/expenses/categories');
    return response.data;
  },
};