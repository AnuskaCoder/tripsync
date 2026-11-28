import { BarChart2, DollarSign, TrendingUp, Users, PieChart, Download, Calendar, Filter, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import { formatCurrency, formatDate, cn } from '@/utils/cn';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart as RechartsPieChart, Pie, Cell,
} from 'recharts';

interface CategorySpending {
  category: string;
  amount: number;
  percentage: number;
  color: string;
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

const mockCategorySpending: CategorySpending[] = [
  { category: 'Hotels & Accommodation', amount: 4500000, percentage: 41, color: '#3B82F6' },
  { category: 'Flights', amount: 2800000, percentage: 26, color: '#10B981' },
  { category: 'Food & Restaurants', amount: 1200000, percentage: 11, color: '#F59E0B' },
  { category: 'Activities & Entertainment', amount: 800000, percentage: 7, color: '#8B5CF6' },
  { category: 'Local Transportation', amount: 600000, percentage: 5, color: '#EF4444' },
  { category: 'Shopping', amount: 400000, percentage: 4, color: '#EC4899' },
  { category: 'Other', amount: 700000, percentage: 6, color: '#6B7280' },
];

const mockFamilySpending: FamilySpending[] = [
  { family: 'Wilson Family', amount: 2100000, percentage: 38, color: '#3B82F6' },
  { family: 'Smith Family', amount: 1800000, percentage: 32, color: '#10B981' },
  { family: 'Individual Participants', amount: 1700000, percentage: 30, color: '#F59E0B' },
];

const mockDailySpending: DailySpending[] = [
  { date: '2025-01-15', amount: 4800000 },
  { date: '2025-01-16', amount: 1200000 },
  { date: '2025-01-17', amount: 900000 },
  { date: '2025-01-18', amount: 600000 },
  { date: '2025-01-19', amount: 300000 },
  { date: '2025-01-20', amount: 200000 },
];

const totalSpent = mockCategorySpending.reduce((sum, c) => sum + c.amount, 0);
const budget = 5000000;
const budgetUsed = Math.round((totalSpent / budget) * 100);

const COLORS = mockCategorySpending.map(c => c.color);

export function TripAnalyticsPage() {
  const [dateRange, setDateRange] = useState<'all' | 'week' | 'month'>('all');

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
              <div className={cn('h-full rounded-full transition-all', budgetUsed > 80 ? 'bg-red-500' : budgetUsed > 50 ? 'bg-yellow-500' : 'bg-green-500')} style={{ width: `${Math.min(budgetUsed, 100)}%` }} />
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
                <p className="text-2xl font-bold text-navy-900 mt-1">{mockCategorySpending.length}</p>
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
              <BarChart data={mockCategorySpending} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} vertical={true} stroke="#e2e8f0" />
                <XAxis type="number" tickFormatter={v => formatCurrency(v, 'INR')} stroke="#64748b" fontSize={12} />
                <YAxis dataKey="category" type="category" width={160} stroke="#64748b" fontSize={12} />
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value, 'INR'), 'Amount']}
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#f8fafc' }}
                />
                <Legend />
                <Bar dataKey="amount" name="Amount" radius={[0, 4, 4, 0]}>
                  {mockCategorySpending.map((_, index) => (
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
                  data={mockFamilySpending}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  dataKey="amount"
                  nameKey="family"
                  label={({ family, percentage }) => `${family} ${(percentage * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {mockFamilySpending.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index]} />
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
              <BarChart data={mockDailySpending}>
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
              {[
                { name: 'John Doe', avatar: 'JD', paid: 4500000, share: 2000000, balance: 2500000, color: 'bg-purple-100 text-purple-600' },
                { name: 'Jane Smith', avatar: 'JS', paid: 2800000, share: 2000000, balance: 800000, color: 'bg-blue-100 text-blue-600' },
                { name: 'Mike Wilson', avatar: 'MW', paid: 150000, share: 2000000, balance: -1850000, color: 'bg-red-100 text-red-600' },
                { name: 'Sarah Johnson', avatar: 'SJ', paid: 120000, share: 2000000, balance: -1880000, color: 'bg-orange-100 text-orange-600' },
              ].map((person, index) => (
                <div key={index} className="flex items-center gap-4">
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
                {mockCategorySpending.map((cat) => (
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
                    <td className="px-4 py-4 text-navy-500">{Math.ceil(cat.amount / 500000)} expenses</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}