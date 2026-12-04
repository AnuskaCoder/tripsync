import { useState, useEffect } from 'react';
import { MapPin, Calendar, DollarSign, Users, TrendingUp, Clock, AlertTriangle, Plus, MoreVertical, Edit, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { formatDate, formatCurrency, cn } from '@/utils/cn';
import { tripApi } from '@/services/tripApi';
import type { TripDashboardSummary } from '@/types';

export function TripOverviewPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const [trip, setTrip] = useState<TripDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (tripId) {
      loadTrip();
    }
  }, [tripId]);

  const loadTrip = async () => {
    try {
      setIsLoading(true);
      const data = await tripApi.getTripDashboard(tripId!);
      setTrip(data);
    } catch (error) {
      toast.error('Failed to load trip');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64" role="status" aria-label="Loading trip">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="text-center py-16">
        <AlertTriangle className="mx-auto h-12 w-12 text-red-500 mb-4" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-navy-900 mb-2">Trip Not Found</h1>
        <p className="text-navy-600">This trip doesn't exist or you don't have access.</p>
      </div>
    );
  }

  const budgetUsed = trip.estimatedBudgetMinor
    ? Math.round((trip.totalExpensesMinor / trip.estimatedBudgetMinor) * 100)
    : 0;

  const daysRemaining = Math.max(0, Math.ceil((new Date(trip.trip.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)));

  return (
    <div className="space-y-6">
      {/* Trip Hero */}
      <div className="relative rounded-2xl overflow-hidden">
        <div className="w-full h-64 bg-navy-100 flex items-center justify-center">
          <MapPin className="h-16 w-16 text-navy-300" aria-hidden="true" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-navy-900/80 via-transparent to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <span className={cn(
                'inline-flex items-center px-3 py-1 rounded-full text-sm font-medium',
                trip.trip.status === 'ACTIVE' ? 'bg-green-500 text-white' :
                trip.trip.status === 'DRAFT' ? 'bg-navy-500 text-white' :
                'bg-gray-500 text-white'
              )}>
                {trip.trip.status}
              </span>
              <h1 className="text-3xl font-bold mt-2">{trip.trip.title}</h1>
              <p className="flex items-center gap-2 mt-1 text-navy-200">
                <MapPin className="h-5 w-5" aria-hidden="true" />
                {trip.trip.destination}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link to={`/trips/${tripId}/expenses`} className="btn-secondary text-white bg-white/10 hover:bg-white/20 border-white/20">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Expense
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-navy-500">Budget Used</p>
                <p className="text-2xl font-bold text-navy-900">
                  {trip.estimatedBudgetMinor ? `${budgetUsed}%` : '—'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-primary-100">
                <DollarSign className="h-6 w-6 text-primary-600" aria-hidden="true" />
              </div>
            </div>
            {trip.estimatedBudgetMinor && (
              <div className="mt-3 h-2 bg-navy-200 rounded-full overflow-hidden">
                <div
                  className={cn('h-full rounded-full transition-all', budgetUsed > 80 ? 'bg-red-500' : budgetUsed > 50 ? 'bg-yellow-500' : 'bg-green-500')}
                  style={{ width: `${Math.min(budgetUsed, 100)}%` }}
                />
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-navy-500">Total Expenses</p>
                <p className="text-2xl font-bold text-navy-900">
                  {formatCurrency(trip.totalExpensesMinor, trip.trip.currency)}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-green-100">
                <TrendingUp className="h-6 w-6 text-green-600" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-2 text-sm text-navy-500">{trip.expenseCount ?? trip.recentExpenses?.length ?? 0} expenses recorded</p>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-navy-500">Participants</p>
                <p className="text-2xl font-bold text-navy-900">{trip.participantCount}</p>
              </div>
              <div className="p-3 rounded-lg bg-teal-100">
                <Users className="h-6 w-6 text-teal-600" aria-hidden="true" />
              </div>
            </div>
            <Link to={`/trips/${tripId}/participants`} className="mt-2 text-sm text-primary-600 hover:text-primary-700 font-medium">
              Manage participants
            </Link>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-navy-500">Days Remaining</p>
                <p className="text-2xl font-bold text-navy-900">{daysRemaining}</p>
              </div>
              <div className="p-3 rounded-lg bg-orange-100">
                <Clock className="h-6 w-6 text-orange-600" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-2 text-sm text-navy-500">
              {formatDate(trip.trip.startDate)} - {formatDate(trip.trip.endDate)}
            </p>
          </div>
        </div>
      </div>

      {/* Description */}
      {trip.trip.description && (
        <div className="card">
          <div className="card-body">
            <h2 className="text-lg font-semibold text-navy-900 mb-3">About this trip</h2>
            <p className="text-navy-600">{trip.trip.description}</p>
          </div>
        </div>
      )}

      {/* Upcoming Activities & Recent Expenses */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming Activities */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="text-lg font-semibold text-navy-900 flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary-600" aria-hidden="true" />
              Upcoming Activities
            </h2>
            <Link to={`/trips/${tripId}/itinerary`} className="text-sm text-primary-600 hover:text-primary-700">
              View all
            </Link>
          </div>
          <div className="divide-y divide-navy-200">
            {trip.upcomingActivities.slice(0, 5).map((activity) => (
              <div key={activity.id} className="p-4 flex items-center gap-4 hover:bg-navy-50">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-100 flex-shrink-0">
                  <Clock className="h-6 w-6 text-primary-600" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-navy-900 truncate">{activity.title}</h3>
                  <p className="text-sm text-navy-500 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {activity.startTime} - {activity.endTime}
                  </p>
                  <p className="text-sm text-navy-500 flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {activity.location}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {trip.upcomingActivities.length === 0 && (
            <div className="card-body text-center py-8">
              <Clock className="mx-auto h-10 w-10 text-navy-300 mb-3" aria-hidden="true" />
              <p className="text-navy-600">No upcoming activities</p>
            </div>
          )}
        </div>

        {/* Recent Expenses */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="text-lg font-semibold text-navy-900 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary-600" aria-hidden="true" />
              Recent Expenses
            </h2>
            <Link to={`/trips/${tripId}/expenses`} className="text-sm text-primary-600 hover:text-primary-700">
              View all
            </Link>
          </div>
          <div className="divide-y divide-navy-200">
            {trip.recentExpenses.slice(0, 5).map((expense) => (
              <div key={expense.id} className="p-4 flex items-center justify-between hover:bg-navy-50">
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-100">
                    <DollarSign className="h-5 w-5 text-navy-600" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-medium text-navy-900">{expense.title}</h3>
                    <p className="text-sm text-navy-500">{expense.category?.name || 'Expense'} • {formatDate(expense.expenseDate)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-navy-900">{formatCurrency(expense.amountMinor, trip.trip.currency)}</p>
                  <p className="text-xs text-navy-500">Paid by {expense.paidBy}</p>
                </div>
              </div>
            ))}
          </div>
          {trip.recentExpenses.length === 0 && (
            <div className="card-body text-center py-8">
              <DollarSign className="mx-auto h-10 w-10 text-navy-300 mb-3" aria-hidden="true" />
              <p className="text-navy-600">No expenses recorded yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-lg font-semibold text-navy-900">Quick Actions</h2>
        </div>
        <div className="card-body">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link to={`/trips/${tripId}/expenses`} className="btn-outline h-20 flex flex-col items-center justify-center gap-2">
              <DollarSign className="h-6 w-6" aria-hidden="true" />
              Add Expense
            </Link>
            <Link to={`/trips/${tripId}/itinerary`} className="btn-outline h-20 flex flex-col items-center justify-center gap-2">
              <MapPin className="h-6 w-6" aria-hidden="true" />
              Edit Itinerary
            </Link>
            <Link to={`/trips/${tripId}/settlements`} className="btn-outline h-20 flex flex-col items-center justify-center gap-2">
              <Users className="h-6 w-6" aria-hidden="true" />
              View Settlements
            </Link>
            <Link to={`/trips/${tripId}/ai-copilot`} className="btn-outline h-20 flex flex-col items-center justify-center gap-2">
              <TrendingUp className="h-6 w-6" aria-hidden="true" />
              AI Copilot
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}