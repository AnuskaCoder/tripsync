import { useQuery, useMutation } from '@tanstack/react-query';
import { DollarSign, TrendingUp, PieChart, Download, Sparkles, Loader2 } from 'lucide-react';
import { useState, useMemo } from 'react';
import { formatCurrency, formatDate, cn } from '@/utils/cn';
import { toast } from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart as RechartsPieChart, Pie, Cell,
} from 'recharts';
import { expenseApi } from '@/services/expenseApi';
import { settlementApi } from '@/services/settlementApi';
import { analyticsApi, type PostTripReport } from '@/services/analyticsApi';
import { tripApi } from '@/services/tripApi';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, Button } from '@/components/ui';
import { useParams } from 'react-router-dom';
import type { Expense, ParticipantBalance } from '@/types';

const CATEGORY_COLORS: Record<string, string> = {
  'Hotels & Accommodation': '#3B82F6',
  Flights: '#10B981',
  'Food & Restaurants': '#F59E0B',
  'Activities & Entertainment': '#8B5CF6',
  'Local Transportation': '#EF4444',
  Shopping: '#84CC16',
  Other: '#6B7280',
  Transport: '#EF4444',
  Train: '#10B981',
  Bus: '#F59E0B',
  Car: '#EF4444',
  Tickets: '#14B8A6',
  'Emergency Expenses': '#DC2626',
};

interface CategorySpending {
  category: string;
  amount: number;
  percentage: number;
  color: string;
  count: number;
}

interface FamilySpending {
  family: string;
  amount: number;
  percentage: number;
  color: string;
}

interface DailySpending {
  date: string;
  amount: number;
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-pulse">
        <div>
          <div className="h-6 w-48 bg-navy-200 rounded" />
          <div className="h-4 w-64 bg-navy-200 rounded mt-1" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-10 w-32 bg-navy-200 rounded" />
          <div className="h-10 w-32 bg-navy-200 rounded" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="card animate-pulse">
            <div className="card-body">
              <div className="flex items-center justify-between">
                <div>
                  <div className="h-3 w-24 bg-navy-200 rounded" />
                  <div className="h-6 w-32 bg-navy-200 rounded mt-2" />
                </div>
                <div className="h-12 w-12 bg-navy-200 rounded-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[1, 2].map((i) => (
          <div key={i} className="card animate-pulse">
            <div className="card-header">
              <div className="h-5 w-48 bg-navy-200 rounded" />
            </div>
            <div className="card-body h-80 bg-navy-200 rounded" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[1, 2].map((i) => (
          <div key={i} className="card animate-pulse">
            <div className="card-header">
              <div className="h-5 w-48 bg-navy-200 rounded" />
            </div>
            <div className="card-body h-80 bg-navy-200 rounded" />
          </div>
        ))}
      </div>
      <div className="card animate-pulse">
        <div className="card-header">
          <div className="h-5 w-48 bg-navy-200 rounded" />
        </div>
        <div className="card-body">
          <div className="h-4 w-full bg-navy-200 rounded mb-4" />
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="h-12 bg-navy-50 border-b border-navy-200" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function TripAnalyticsPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const [dateRange, setDateRange] = useState<'all' | 'week' | 'month'>('all');

  const { data: expensesData, isLoading: expensesLoading, error: expensesError } = useQuery({
    queryKey: ['tripExpenses', tripId],
    queryFn: () => expenseApi.getExpenses(tripId!, { size: 1000 }),
    enabled: !!tripId,
  });

  const { data: balancesData, isLoading: balancesLoading, error: balancesError } = useQuery({
    queryKey: ['tripBalances', tripId],
    queryFn: () => settlementApi.getBalances(tripId!),
    enabled: !!tripId,
  });

  const { data: overview } = useQuery({
    queryKey: ['tripAnalyticsOverview', tripId],
    queryFn: () => analyticsApi.getOverview(tripId!),
    enabled: !!tripId,
  });

  const { data: tripData } = useQuery({
    queryKey: ['trip', tripId],
    queryFn: () => tripApi.getTrip(tripId!),
    enabled: !!tripId,
  });

  const [report, setReport] = useState<PostTripReport | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [exporting, setExporting] = useState<'csv' | 'pdf' | null>(null);

  const reportMutation = useMutation({
    mutationFn: () => analyticsApi.getPostTripReport(tripId!),
    onSuccess: (data) => { setReport(data); setReportOpen(true); },
    onError: () => toast.error('Failed to generate post-trip report'),
  });

  const handleExport = async (format: 'csv' | 'pdf') => {
    if (!tripId) return;
    setExporting(format);
    try {
      if (format === 'csv') await analyticsApi.exportCsv(tripId);
      else await analyticsApi.exportPdf(tripId);
      toast.success(`Report exported as ${format.toUpperCase()}`);
    } catch { toast.error(`Failed to export ${format.toUpperCase()}`); }
    finally { setExporting(null); }
  };

  const isLoading = expensesLoading || balancesLoading;
  const error = expensesError || balancesError;

  const allExpenses = useMemo(() => expensesData?.content || [], [expensesData]);
  const expenses = useMemo(() => {
    if (dateRange === 'all') return allExpenses;
    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setDate(now.getDate() - (dateRange === 'week' ? 7 : 30));
    return allExpenses.filter((e: Expense) => {
      if (!e.expenseDate) return false;
      return new Date(e.expenseDate) >= cutoff;
    });
  }, [allExpenses, dateRange]);
  const balances = useMemo(() => balancesData?.balances || [], [balancesData]);

  // Compute category spending
  const categorySpending = useMemo((): CategorySpending[] => {
    if (dateRange === 'all' && overview?.byCategory && overview.byCategory.length > 0) {
      const rows = overview.byCategory.map((c) => {
        const category = (c.categoryName || c.category || c.name || 'Other') as string;
        const amount = (c.amountMinor ?? c.amount ?? c.totalMinor ?? 0) as number;
        return { category, amount, count: (c.expenseCount ?? c.count ?? 0) as number, color: CATEGORY_COLORS[category] || '#6B7280' };
      });
      const t = rows.reduce((s, r) => s + r.amount, 0);
      return rows.map((r) => ({ ...r, percentage: t > 0 ? Math.round((r.amount / t) * 100) : 0 })).sort((a, b) => b.amount - a.amount);
    }
    const categoryMap = new Map<string, { amount: number; count: number }>();
    
    expenses.forEach((expense: Expense) => {
      const category = expense.category?.name || 'Other';
      const existing = categoryMap.get(category) || { amount: 0, count: 0 };
      existing.amount += expense.amountMinor || 0;
      existing.count += 1;
      categoryMap.set(category, existing);
    });

    const total = Array.from(categoryMap.values()).reduce((sum, c) => sum + c.amount, 0);
    
    return Array.from(categoryMap.entries())
      .map(([category, data]) => ({
        category,
        amount: data.amount,
        percentage: total > 0 ? Math.round((data.amount / total) * 100) : 0,
        color: CATEGORY_COLORS[category] || '#6B7280',
        count: data.count,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses, overview, dateRange]);

  // Compute family spending
  const familySpending = useMemo((): FamilySpending[] => {
    if (dateRange === 'all' && overview?.byFamily && overview.byFamily.length > 0) {
      const familyColors = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16', '#F97316'];
      const rows = overview.byFamily.map((f, index) => ({
        family: (f.familyName || f.family || f.name || 'Individual Participants') as string,
        amount: (f.amountMinor ?? f.amount ?? f.totalMinor ?? 0) as number,
        color: familyColors[index % familyColors.length],
      }));
      const t = rows.reduce((s, r) => s + r.amount, 0);
      return rows.map((r) => ({ ...r, percentage: t > 0 ? Math.round((r.amount / t) * 100) : 0 })).sort((a, b) => b.amount - a.amount);
    }
    const familyMap = new Map<string, number>();
    
    balances.forEach((balance: ParticipantBalance) => {
      const key = balance.familyName || balance.user?.fullName || 'Individual Participants';
      const existing = familyMap.get(key) || 0;
      familyMap.set(key, existing + (balance.totalPaidMinor || 0));
    });

    const total = Array.from(familyMap.values()).reduce((sum, a) => sum + a, 0);
    const familyColors = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16', '#F97316'];
    
    return Array.from(familyMap.entries())
      .map(([family, amount], index) => ({
        family,
        amount,
        percentage: total > 0 ? Math.round((amount / total) * 100) : 0,
        color: familyColors[index % familyColors.length],
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [balances, overview, dateRange]);

  // Compute daily spending
  const dailySpending = useMemo((): DailySpending[] => {
    if (dateRange === 'all' && overview?.dailySpending && overview.dailySpending.length > 0) {
      return overview.dailySpending
        .map((d) => ({ date: String(d.date), amount: (d.amountMinor ?? d.amount ?? 0) as number }))
        .sort((a, b) => a.date.localeCompare(b.date));
    }
    const dailyMap = new Map<string, number>();
    
    expenses.forEach((expense: Expense) => {
      if (expense.expenseDate) {
        const date = expense.expenseDate.split('T')[0]; // Get date part only
        const existing = dailyMap.get(date) || 0;
        dailyMap.set(date, existing + (expense.amountMinor || 0));
      }
    });

    return Array.from(dailyMap.entries())
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [expenses, overview, dateRange]);

  // Top spenders from balances (supplemented by overview.byParticipant when available)
  const topSpenders = useMemo(() => {
    if (dateRange === 'all' && overview?.byParticipant && overview.byParticipant.length > 0) {
      return overview.byParticipant
        .map((p) => {
          const name = (p.userName || p.name || 'Unknown') as string;
          const balance = (p.balanceMinor ?? 0) as number;
          return {
            name,
            avatar: name.split(' ').map((n: string) => n[0]).join('') || 'U',
            paid: (p.totalPaidMinor ?? p.paidMinor ?? p.amountMinor ?? 0) as number,
            share: (p.totalShareMinor ?? p.shareMinor ?? 0) as number,
            balance,
            color: balance >= 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600',
          };
        })
        .sort((a, b) => b.paid - a.paid)
        .slice(0, 10);
    }
    return balances
      .map((balance: ParticipantBalance) => ({
        name: balance.user?.fullName || 'Unknown',
        avatar: balance.user?.fullName?.split(' ').map(n => n[0]).join('') || 'U',
        paid: balance.totalPaidMinor || 0,
        share: balance.totalShareMinor || 0,
        balance: balance.balanceMinor || 0,
        color: balance.balanceMinor >= 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600',
      }))
      .sort((a, b) => b.paid - a.paid)
      .slice(0, 10);
  }, [balances, overview, dateRange]);

  const totalSpent = dateRange === 'all' && overview?.totalSpentMinor != null
    ? overview.totalSpentMinor
    : categorySpending.reduce((sum, c) => sum + c.amount, 0);
  const budget = overview?.budgetMinor ?? tripData?.estimatedBudgetMinor ?? 0;
  const budgetUsedRaw = overview?.budgetUsedPercentage;
  const budgetUsed = dateRange === 'all' && budgetUsedRaw != null
    ? Math.min(Math.round(budgetUsedRaw), 100)
    : budget > 0 ? Math.min(Math.round((totalSpent / budget) * 100), 100) : 0;
  const remaining = dateRange === 'all' && overview?.remainingMinor != null
    ? overview.remainingMinor
    : Math.max(0, budget - totalSpent);
  const totalCategories = categorySpending.length;

  const COLORS = categorySpending.map(c => c.color);

  if (isLoading) {
    return <AnalyticsSkeleton />;
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Analytics</h1>
            <p className="text-navy-600 mt-1">Trip spending insights and reports</p>
          </div>
          <button className="btn-secondary" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
        <div className="card text-center py-16">
          <p className="text-red-600">Failed to load analytics data. Please try again.</p>
          <button className="btn-primary mt-4" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Analytics</h1>
          <p className="text-navy-600 mt-1">Trip spending insights and reports</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as 'all' | 'week' | 'month')}
            className="input w-auto"
          >
            <option value="all">All Time</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn-primary" onClick={() => reportMutation.mutate()} disabled={reportMutation.isPending}>
              {reportMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4 mr-2" aria-hidden="true" />}
              Post-trip AI Report
            </button>
            <button className="btn-secondary" onClick={() => handleExport('csv')} disabled={exporting !== null}>
              <Download className="h-4 w-4 mr-2" aria-hidden="true" />
              {exporting === 'csv' ? 'Exporting…' : 'Export CSV'}
            </button>
            <button className="btn-secondary" onClick={() => handleExport('pdf')} disabled={exporting !== null}>
              <Download className="h-4 w-4 mr-2" aria-hidden="true" />
              {exporting === 'pdf' ? 'Exporting…' : 'Export PDF'}
            </button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-navy-500">Total Spent</p>
                <p className="text-2xl font-bold text-navy-900 mt-1">{formatCurrency(totalSpent, 'INR')}</p>
              </div>
              <div className="p-3 rounded-lg bg-primary-100">
                <DollarSign className="h-6 w-6 text-primary-600" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-navy-500">Budget Used</p>
                <p className="text-2xl font-bold text-navy-900 mt-1">{budgetUsed}%</p>
              </div>
              <div className="p-3 rounded-lg bg-green-100">
                <TrendingUp className="h-6 w-6 text-green-600" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3 h-2 bg-navy-200 rounded-full overflow-hidden">
              <div className={cn('h-full rounded-full transition-all', budgetUsed > 80 ? 'bg-red-500' : budgetUsed > 50 ? 'bg-yellow-500' : 'bg-green-500')} style={{ width: `${budgetUsed}%` }} />
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-navy-500">Remaining</p>
                <p className="text-2xl font-bold text-navy-900 mt-1">{formatCurrency(remaining, 'INR')}</p>
              </div>
              <div className="p-3 rounded-lg bg-teal-100">
                <DollarSign className="h-6 w-6 text-teal-600" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-navy-500">Categories</p>
                <p className="text-2xl font-bold text-navy-900 mt-1">{totalCategories}</p>
              </div>
              <div className="p-3 rounded-lg bg-purple-100">
                <PieChart className="h-6 w-6 text-purple-600" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Breakdown */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="text-lg font-semibold text-navy-900">Spending by Category</h2>
            <select className="input w-auto text-sm">
              <option value="amount">By Amount</option>
              <option value="percentage">By Percentage</option>
            </select>
          </div>
          <div className="card-body h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categorySpending} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} vertical={true} stroke="#e2e8f0" />
                <XAxis type="number" tickFormatter={v => formatCurrency(v, 'INR')} stroke="#64748b" fontSize={12} />
                <YAxis dataKey="category" type="category" width={200} stroke="#64748b" fontSize={12} />
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value, 'INR'), 'Amount']}
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#f8fafc' }}
                />
                <Legend />
                <Bar dataKey="amount" name="Amount" radius={[0, 4, 4, 0]}>
                  {categorySpending.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Family Spending */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-navy-900">Spending by Family</h2>
          </div>
          <div className="card-body h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={familySpending}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  dataKey="amount"
                  nameKey="family"
                  label={({ family, percentage }) => `${family} ${percentage}%`}
                  labelLine={false}
                >
                  {familySpending.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={familySpending[index]?.color || '#6B7280'} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value, 'INR'), 'Amount']}
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#f8fafc' }}
                />
                <Legend />
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Daily Spending */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-navy-900">Daily Spending Trend</h2>
          </div>
          <div className="card-body h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySpending}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tickFormatter={d => formatDate(d, { month: 'short', day: 'numeric' })} stroke="#64748b" fontSize={12} />
                <YAxis tickFormatter={v => formatCurrency(v, 'INR')} stroke="#64748b" fontSize={12} />
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value, 'INR'), 'Amount']}
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#f8fafc' }}
                />
                <Bar dataKey="amount" name="Daily Spending" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Individual Spending */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-navy-900">Top Spenders</h2>
          </div>
          <div className="card-body">
            <div className="space-y-4">
              {topSpenders.map((person, index) => (
                <div key={person.name || index} className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: person.color.replace('text-', 'bg-').replace('600', '100') }}>
                    <span className="font-medium" style={{ color: person.color.replace('bg-', 'text-').replace('100', '600') }}>{person.avatar}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-navy-900">{person.name}</p>
                    <p className="text-sm text-navy-500">Paid: {formatCurrency(person.paid, 'INR')} • Share: {formatCurrency(person.share, 'INR')}</p>
                  </div>
                  <div className="text-right">
                    <p className={cn('font-semibold', person.balance >= 0 ? 'text-green-600' : 'text-red-600')}>
                      {person.balance >= 0 ? '+' : ''}{formatCurrency(person.balance, 'INR')}
                    </p>
                    <p className="text-xs text-navy-500">{person.balance >= 0 ? 'Gets back' : 'Owes'}</p>
                  </div>
                </div>
              ))}
              {topSpenders.length === 0 && (
                <p className="text-center text-navy-500 py-8">No spending data available yet</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Category Details Table */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-lg font-semibold text-navy-900">Category Details</h2>
        </div>
        <div className="card-body p-0">
          <div className="overflow-x-auto">
            <table className="w-full" role="table">
              <thead className="bg-navy-50 border-b border-navy-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Category</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-navy-600 uppercase tracking-wider">Amount</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-navy-600 uppercase tracking-wider">% of Total</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Transactions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-200">
                {categorySpending.map((cat) => (
                  <tr key={cat.category} className="hover:bg-navy-50">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ backgroundColor: cat.color + '20' }}>
                          <div className="h-4 w-4 rounded" style={{ backgroundColor: cat.color }} />
                        </div>
                        <span className="font-medium text-navy-900">{cat.category}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right font-medium text-navy-900">{formatCurrency(cat.amount, 'INR')}</td>
                    <td className="px-4 py-4 text-right text-navy-600">{cat.percentage}%</td>
                    <td className="px-4 py-4 text-navy-500">{cat.count} expenses</td>
                  </tr>
                ))}
                {categorySpending.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-navy-500">
                      No expense data available yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="sm:max-w-[640px] max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{report?.title || 'Post-trip Report'}</DialogTitle></DialogHeader>
          {report ? (
            <div className="space-y-4">
              <p className="text-navy-700 leading-relaxed">{report.summary}</p>
              {report.highlights?.length > 0 && (
                <div>
                  <h3 className="font-semibold text-navy-900 mb-2">Highlights</h3>
                  <ul className="list-disc pl-5 space-y-1 text-navy-700">{report.highlights.map((h, i) => <li key={i}>{h}</li>)}</ul>
                </div>
              )}
              {report.recommendations?.length > 0 && (
                <div>
                  <h3 className="font-semibold text-navy-900 mb-2">Recommendations</h3>
                  <ul className="list-disc pl-5 space-y-1 text-navy-700">{report.recommendations.map((r, i) => <li key={i}>{r}</li>)}</ul>
                </div>
              )}
              {report.generatedAt && <p className="text-xs text-navy-500">Generated {formatDate(report.generatedAt)}</p>}
            </div>
          ) : <p className="text-navy-500">No report yet.</p>}
          <DialogFooter><Button variant="outline" onClick={() => setReportOpen(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}