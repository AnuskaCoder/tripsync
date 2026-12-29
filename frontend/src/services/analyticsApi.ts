import { api } from './api';

export interface AnalyticsCategoryItem {
  categoryId?: string;
  category?: string;
  categoryName?: string;
  name?: string;
  amountMinor?: number;
  amount?: number;
  totalMinor?: number;
  percentage?: number;
  expenseCount?: number;
  count?: number;
  [key: string]: unknown;
}

export interface AnalyticsFamilyItem {
  familyId?: string | null;
  familyName?: string;
  family?: string;
  name?: string;
  amountMinor?: number;
  amount?: number;
  totalMinor?: number;
  percentage?: number;
  memberCount?: number;
  [key: string]: unknown;
}

export interface AnalyticsParticipantItem {
  userId?: string;
  userName?: string;
  name?: string;
  totalPaidMinor?: number;
  paidMinor?: number;
  amountMinor?: number;
  totalShareMinor?: number;
  shareMinor?: number;
  balanceMinor?: number;
  expenseCount?: number;
  [key: string]: unknown;
}

export interface AnalyticsDailyItem {
  date: string;
  amountMinor?: number;
  amount?: number;
  expenseCount?: number;
  [key: string]: unknown;
}

export interface AnalyticsOverview {
  tripId: string;
  totalSpentMinor: number;
  budgetMinor?: number | null;
  budgetUsedPercentage?: number | null;
  remainingMinor?: number | null;
  expenseCount: number;
  byCategory?: AnalyticsCategoryItem[];
  byFamily?: AnalyticsFamilyItem[];
  byParticipant?: AnalyticsParticipantItem[];
  dailySpending?: AnalyticsDailyItem[];
  plannedVsActual?: unknown;
  settlement?: unknown;
  [key: string]: unknown;
}

export interface PostTripReport {
  title: string;
  summary: string;
  highlights: string[];
  recommendations: string[];
  generatedAt: string;
}

async function downloadBlob(tripId: string, format: 'csv' | 'pdf'): Promise<void> {
  const response = await api.get<Blob>(`/v1/trips/${tripId}/analytics/export.${format}`, {
    responseType: 'blob',
  });
  const blob = response.data instanceof Blob ? response.data : new Blob([response.data as unknown as BlobPart]);
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `trip-${tripId}-analytics.${format}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export const analyticsApi = {
  async getOverview(tripId: string): Promise<AnalyticsOverview> {
    const response = await api.get<AnalyticsOverview>(`/v1/trips/${tripId}/analytics/overview`);
    return response.data;
  },

  async exportCsv(tripId: string): Promise<void> {
    await downloadBlob(tripId, 'csv');
  },

  async exportPdf(tripId: string): Promise<void> {
    await downloadBlob(tripId, 'pdf');
  },

  async getPostTripReport(tripId: string): Promise<PostTripReport> {
    const response = await api.post<PostTripReport>(`/v1/trips/${tripId}/analytics/post-trip-report`);
    return response.data;
  },
};
