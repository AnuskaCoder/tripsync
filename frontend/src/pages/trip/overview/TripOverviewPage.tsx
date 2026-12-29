import { useState, useEffect, useCallback } from 'react';
import {
  MapPin, DollarSign, Users, TrendingUp, Clock, AlertTriangle,
  Plus, ChevronRight, CalendarDays, Wallet, ArrowRightLeft,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { formatDate, formatCurrency, cn } from '@/utils/cn';
import { tripApi } from '@/services/tripApi';
import type { TripDashboardSummary, ParticipantBalance } from '@/types';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getCoverGradient(destination = '', title = '') {
  const text = `${destination} ${title}`.toLowerCase();
  if (/beach|coast|sea|goa|maldiv|bali|hawaii/.test(text))
    return 'from-cyan-400 via-teal-500 to-teal-700';
  if (/mountain|hill|himala|alps|trek|snow/.test(text))
    return 'from-green-400 via-emerald-500 to-emerald-800';
  if (/desert|rajasthan|sahara|dubai/.test(text))
    return 'from-amber-400 via-orange-500 to-orange-700';
  if (/paris|europe|london|rome/.test(text))
    return 'from-indigo-500 via-purple-600 to-purple-800';
  return 'from-navy-600 via-primary-700 to-primary-900';
}

function BalancePill({ balance }: { balance: ParticipantBalance }) {
  const isPositive = balance.balanceMinor >= 0;
  return (
    <div className={cn(
      'flex items-center justify-between rounded-lg px-3 py-2.5 text-sm',
      isPositive ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200',
    )}>
      <div className="flex items-center gap-2 min-w-0">
        <div className={cn(
          'h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0',
          isPositive ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800',
        )}>
          {balance.user?.fullName?.split(' ').map((n) => n[0]).join('').slice(0, 2) ?? '?'}
        </div>
        <span className="font-medium text-navy-900 truncate">{balance.user?.fullName ?? 'Unknown'}</span>
      </div>
      <div className="text-right ml-2 flex-shrink-0">
        <span className={cn('font-semibold', isPositive ? 'text-green-700' : 'text-red-600')}>
          {isPositive ? '+' : ''}{formatCurrency(balance.balanceMinor, 'INR')}
        </span>
        <span className={cn('block text-xs', isPositive ? 'text-green-600' : 'text-red-500')}>
          {isPositive ? 'gets back' : 'owes'}
        </span>
      </div>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export function TripOverviewPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const navigate   = useNavigate();
  const [trip,      setTrip]      = useState<TripDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadTrip = useCallback(async () => {
    if (!tripId) return;
    try {
      setIsLoading(true);
      const data = await tripApi.getTripDashboard(tripId);
      setTrip(data);
    } catch {
      toast.error('Failed to load trip overview');
    } finally {
      setIsLoading(false);
    }
  }, [tripId]);

  useEffect(() => { loadTrip(); }, [loadTrip]);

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
        <p className="text-navy-600 mb-6">This trip doesn't exist or you don't have access.</p>
        <Link to="/trips" className="btn-primary">Back to trips</Link>
      </div>
    );
  }

  const budgetUsed = trip.estimatedBudgetMinor
    ? Math.min(100, Math.round((trip.totalExpensesMinor / trip.estimatedBudgetMinor) * 100))
    : 0;

  const daysRemaining = Math.max(
    0,
    Math.ceil((new Date(trip.trip.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
  );

  const coverGradient  = getCoverGradient(trip.trip.destination, trip.trip.title);
  const coverImageUrl  = trip.trip.coverImageUrl;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative rounded-2xl overflow-hidden">
        {coverImageUrl ? (
          <div
            className="w-full h-64 bg-cover bg-center"
            style={{ backgroundImage: `url(${coverImageUrl})` }}
            role="img"
            aria-label={`Cover for ${trip.trip.title}`}
          />
        ) : (
          <div className={cn('w-full h-64 bg-gradient-to-br', coverGradient)} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-navy-900/80 via-navy-900/20 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <span className={cn(
                'inline-flex items-center px-3 py-1 rounded-full text-sm font-medium',
                trip.trip.status === 'ACTIVE'    ? 'bg-green-500 text-white'  :
                trip.trip.status === 'DRAFT'     ? 'bg-navy-500 text-white'   :
                trip.trip.status === 'COMPLETED' ? 'bg-teal-500 text-white'   :
                                                   'bg-gray-500 text-white',
              )}>
                {trip.trip.status}
              </span>
              <h1 className="text-3xl font-bold mt-2 drop-shadow">{trip.trip.title}</h1>
              <p className="flex items-center gap-2 mt-1 text-white/80">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                {trip.trip.destination}
              </p>
            </div>
            <Link
              to={`/trips/${tripId}/expenses`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/20 hover:bg-white/30 border border-white/30 text-white text-sm font-medium transition-colors backdrop-blur-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Expense
            </Link>
          </div>
        </div>
      </div>

      {/* Key metrics */}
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
                <Wallet className="h-6 w-6 text-primary-600" aria-hidden="true" />
              </div>
            </div>
            {trip.estimatedBudgetMinor ? (
              <div className="mt-3 h-2 bg-navy-200 rounded-full overflow-hidden">
                <div
                  className={cn('h-full rounded-full', budgetUsed > 80 ? 'bg-red-500' : budgetUsed > 50 ? 'bg-yellow-500' : 'bg-green-500')}
                  style={{ width: `${budgetUsed}%` }}
                />
              </div>
            ) : (
              <p className="mt-2 text-xs text-navy-400">No budget set</p>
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
            <p className="mt-2 text-sm text-navy-500">
              {(trip.expenseCount ?? trip.recentExpenses?.length ?? 0)} expenses recorded
            </p>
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
            <Link
              to={`/trips/${tripId}/participants`}
              className="mt-2 inline-flex items-center text-sm text-primary-600 hover:text-primary-700 font-medium"
            >
              Manage
              <ChevronRight className="h-3 w-3 ml-0.5" aria-hidden="true" />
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
                <CalendarDays className="h-6 w-6 text-orange-600" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-2 text-sm text-navy-500">
              {formatDate(trip.trip.startDate)} – {formatDate(trip.trip.endDate)}
            </p>
          </div>
        </div>
      </div>

      {/* Description */}
      {trip.trip.description && (
        <div className="card">
          <div className="card-body">
            <h2 className="text-lg font-semibold text-navy-900 mb-2">About this trip</h2>
            <p className="text-navy-600 leading-relaxed">{trip.trip.description}</p>
          </div>
        </div>
      )}

      {/* Activities + Expenses */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="text-lg font-semibold text-navy-900 flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary-600" aria-hidden="true" />
              Upcoming Activities
            </h2>
            <Link to={`/trips/${tripId}/itinerary`} className="text-sm text-primary-600 hover:text-primary-700 font-medium">
              View all
            </Link>
          </div>
          <div className="divide-y divide-navy-100">
            {(trip.upcomingActivities ?? []).slice(0, 3).map((activity) => (
              <div key={activity.id} className="p-4 flex items-start gap-3 hover:bg-navy-50 transition-colors">
                <div className="h-9 w-9 rounded-lg bg-primary-100 flex items-center justify-center flex-shrink-0">
                  <Clock className="h-4 w-4 text-primary-600" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-navy-900 truncate">{activity.title}</p>
                  {activity.startTime && (
                    <p className="text-xs text-navy-500 mt-0.5">{activity.startTime}{activity.endTime ? ` – ${activity.endTime}` : ''}</p>
                  )}
                  {activity.location && (
                    <p className="text-xs text-navy-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3" aria-hidden="true" /> {activity.location}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
          {(!trip.upcomingActivities || trip.upcomingActivities.length === 0) && (
            <div className="card-body text-center py-8">
              <Clock className="mx-auto h-10 w-10 text-navy-300 mb-2" aria-hidden="true" />
              <p className="text-navy-500 text-sm">No upcoming activities</p>
              <Link to={`/trips/${tripId}/itinerary`} className="mt-3 btn-secondary text-sm inline-flex items-center gap-1">
                <Plus className="h-4 w-4" aria-hidden="true" /> Build Itinerary
              </Link>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="text-lg font-semibold text-navy-900 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary-600" aria-hidden="true" />
              Recent Expenses
            </h2>
            <Link to={`/trips/${tripId}/expenses`} className="text-sm text-primary-600 hover:text-primary-700 font-medium">
              View all
            </Link>
          </div>
          <div className="divide-y divide-navy-100">
            {(trip.recentExpenses ?? []).slice(0, 5).map((expense) => (
              <div key={expense.id} className="p-4 flex items-center justify-between hover:bg-navy-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-navy-100 flex items-center justify-center flex-shrink-0">
                    <DollarSign className="h-4 w-4 text-navy-600" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-medium text-navy-900 text-sm">{expense.title}</p>
                    <p className="text-xs text-navy-500">
                      {expense.category?.name ?? expense.categoryName ?? 'Expense'} · {formatDate(expense.expenseDate)}
                    </p>
                  </div>
                </div>
                <div className="text-right ml-3 flex-shrink-0">
                  <p className="font-semibold text-navy-900 text-sm">
                    {formatCurrency(expense.amountMinor, trip.trip.currency)}
                  </p>
                  <p className="text-xs text-navy-500">
                    {expense.paidByUser?.fullName ?? expense.paidByName ?? 'unknown'}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {(!trip.recentExpenses || trip.recentExpenses.length === 0) && (
            <div className="card-body text-center py-8">
              <DollarSign className="mx-auto h-10 w-10 text-navy-300 mb-2" aria-hidden="true" />
              <p className="text-navy-500 text-sm">No expenses recorded yet</p>
              <Link to={`/trips/${tripId}/expenses`} className="mt-3 btn-secondary text-sm inline-flex items-center gap-1">
                <Plus className="h-4 w-4" aria-hidden="true" /> Add Expense
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Balance summary */}
      {trip.balances && trip.balances.length > 0 && (
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="text-lg font-semibold text-navy-900 flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-primary-600" aria-hidden="true" />
              Balance Summary
            </h2>
            <Link to={`/trips/${tripId}/settlements`} className="text-sm text-primary-600 hover:text-primary-700 font-medium">
              Settle up
            </Link>
          </div>
          <div className="card-body">
            <div className="grid gap-2 sm:grid-cols-2">
              {trip.balances.map((b) => <BalancePill key={b.userId} balance={b} />)}
            </div>
            <p className="mt-3 text-xs text-navy-400">
              Positive = owed money back · Negative = owes money
            </p>
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-lg font-semibold text-navy-900">Quick Actions</h2>
        </div>
        <div className="card-body">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Add Expense',       to: `/trips/${tripId}/expenses`,    Icon: DollarSign,      accent: 'hover:border-primary-400 hover:text-primary-700 hover:bg-primary-50' },
              { label: 'Add Participant',   to: `/trips/${tripId}/participants`, Icon: Users,           accent: 'hover:border-teal-400 hover:text-teal-700 hover:bg-teal-50' },
              { label: 'View Settlements',  to: `/trips/${tripId}/settlements`,  Icon: ArrowRightLeft,  accent: 'hover:border-green-400 hover:text-green-700 hover:bg-green-50' },
              { label: 'AI Copilot',        to: `/trips/${tripId}/ai-copilot`,   Icon: TrendingUp,      accent: 'hover:border-purple-400 hover:text-purple-700 hover:bg-purple-50' },
            ].map(({ label, to, Icon, accent }) => (
              <Link
                key={label}
                to={to}
                className={cn('btn-outline h-20 flex flex-col items-center justify-center gap-2 text-navy-700 transition-colors', accent)}
              >
                <Icon className="h-6 w-6" aria-hidden="true" />
                <span className="text-sm font-medium">{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
