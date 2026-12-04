import { useQuery } from '@tanstack/react-query';
import { DollarSign, TrendingUp, PieChart, Download } from 'lucide-react';
import { useState, useMemo } from 'react';
import { formatCurrency, formatDate, cn } from '@/utils/cn';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart as RechartsPieChart, Pie, Cell,
} from 'recharts';
import { expenseApi } from '@/services/expenseApi';
import { settlementApi } from '@/services/settlementApi';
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

  const isLoading = expensesLoading || balancesLoading;
  const error = expensesError || balancesError;

  const expenses = expensesData?.content || [];
  const balances = balancesData?.balances || [];

  // Compute category spending
  const categorySpending = useMemo((): CategorySpending[] => {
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
  }, [expenses]);

  // Compute family spending
  const familySpending = useMemo((): FamilySpending[] => {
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
  }, [balances]);

  // Compute daily spending
  const dailySpending = useMemo((): DailySpending[] => {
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
  }, [expenses]);

  // Top spenders from balances
  const topSpenders = useMemo(() => {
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
  }, [balances]);

  const totalSpent = categorySpending.reduce((sum, c) => sum + c.amount, 0);
  const budget = 5000000; // TODO: Get from trip settings
  const budgetUsed = budget > 0 ? Math.min(Math.round((totalSpent / budget) * 100), 100) : 0;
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
          <button className="btn-secondary">
            <Download className="h-4 w-4 mr-2" aria-hidden="true" />
            Export Report
          </button>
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
                <p className="text-2xl font-bold text-navy-900 mt-1">{formatCurrency(Math.max(0, budget - totalSpent), 'INR')}</p>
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
    </div>
  );
}