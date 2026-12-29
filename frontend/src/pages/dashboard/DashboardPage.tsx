import { useQuery } from '@tanstack/react-query';
import {
  Briefcase, Plus, Calendar, Users, DollarSign, MapPin,
  TrendingUp, ArrowRight, AlertCircle, CheckCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate, formatCurrency, cn } from '@/utils/cn';
import { tripApi } from '@/services/tripApi';
import { useAuth } from '@/features/auth/AuthContext';
import type { TripSummary, PageResponse } from '@/types';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getGradient(destination = '', title = ''): string {
  const text = `${destination} ${title}`.toLowerCase();
  if (/beach|coast|sea|goa|maldiv|bali/.test(text))
    return 'from-cyan-400 to-teal-600';
  if (/mountain|hill|himala|trek|snow/.test(text))
    return 'from-green-400 to-emerald-700';
  if (/desert|rajasthan|dubai/.test(text))
    return 'from-amber-400 to-orange-600';
  if (/paris|europe|rome|london/.test(text))
    return 'from-indigo-400 to-purple-700';
  const gradients = [
    'from-primary-500 to-primary-700',
    'from-teal-500 to-teal-700',
    'from-purple-500 to-purple-700',
    'from-rose-500 to-pink-700',
    'from-orange-400 to-orange-600',
  ];
  const idx = (title.charCodeAt(0) || 0) % gradients.length;
  return gradients[idx];
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
      status === 'ACTIVE'    ? 'bg-green-100 text-green-700' :
      status === 'DRAFT'     ? 'bg-navy-100 text-navy-700'   :
      status === 'COMPLETED' ? 'bg-teal-100 text-teal-700'   :
      status === 'ARCHIVED'  ? 'bg-gray-100 text-gray-700'   :
                               'bg-yellow-100 text-yellow-700',
    )}>
      {status}
    </span>
  );
}

function BudgetBar({ used }: { used: number }) {
  return (
    <div className="mt-2">
      <div className="flex justify-between text-xs text-navy-500 mb-1">
        <span>Budget used</span>
        <span>{used}%</span>
      </div>
      <div className="h-1.5 bg-navy-200 rounded-full overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all',
            used > 80 ? 'bg-red-500' : used > 50 ? 'bg-yellow-500' : 'bg-green-500',
          )}
          style={{ width: `${Math.min(100, used)}%` }}
        />
      </div>
    </div>
  );
}

// ─── Skeletons ───────────────────────────────────────────────────────────────

function SkeletonStatCards() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="card animate-pulse">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="h-3 w-24 bg-navy-200 rounded" />
                <div className="h-7 w-16 bg-navy-200 rounded" />
              </div>
              <div className="h-12 w-12 bg-navy-200 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function SkeletonTripRows() {
  return (
    <div className="card divide-y divide-navy-200">
      {[1, 2, 3].map((i) => (
        <div key={i} className="p-4 flex items-center gap-4 animate-pulse">
          <div className="h-14 w-14 bg-navy-200 rounded-lg flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-48 bg-navy-200 rounded" />
            <div className="h-3 w-32 bg-navy-200 rounded" />
          </div>
          <div className="h-5 w-16 bg-navy-200 rounded-full" />
        </div>
      ))}
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export function DashboardPage() {
  const { user } = useAuth();

  const { data: tripsData, isLoading, error, refetch } = useQuery<PageResponse<TripSummary>>({
    queryKey: ['myTrips'],
    queryFn: () => tripApi.getMyTrips({ size: 20, sortBy: 'updatedAt', sortDir: 'desc' }),
  });

  const trips = tripsData?.content ?? [];

  const activeCount   = trips.filter((t) => t.status === 'ACTIVE').length;
  const upcomingCount = trips.filter((t) => t.status === 'DRAFT').length;
  const totalSpent    = trips.reduce((s, t) => s + (t.totalExpensesMinor ?? 0), 0);
  const totalBudget   = trips.reduce((s, t) => s + (t.estimatedBudgetMinor ?? 0), 0);
  const budgetUsed    = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  const statCards = [
    {
      label: 'Active Trips',
      value: isLoading ? '—' : String(activeCount),
      icon: Briefcase,
      color: 'text-green-600 bg-green-100',
      href: '/trips?status=ACTIVE',
    },
    {
      label: 'Upcoming Trips',
      value: isLoading ? '—' : String(upcomingCount),
      icon: Calendar,
      color: 'text-primary-600 bg-primary-100',
      href: '/trips?status=DRAFT',
    },
    {
      label: 'Total Spent',
      value: isLoading ? '—' : formatCurrency(totalSpent, 'INR'),
      icon: DollarSign,
      color: 'text-teal-600 bg-teal-100',
      href: '/analytics',
    },
    {
      label: 'Total Trips',
      value: isLoading ? '—' : String(trips.length),
      icon: TrendingUp,
      color: 'text-purple-600 bg-purple-100',
      href: '/trips',
    },
  ];

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Dashboard</h1>
            <p className="text-navy-600 mt-1">Welcome back! Here's your travel overview.</p>
          </div>
          <Link to="/trips/new" className="btn-primary inline-flex items-center gap-2">
            <Plus className="h-4 w-4" aria-hidden="true" /> New Trip
          </Link>
        </div>
        <SkeletonStatCards />
        <SkeletonTripRows />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-2xl font-bold text-navy-900">Dashboard</h1>
          <Link to="/trips/new" className="btn-primary inline-flex items-center gap-2">
            <Plus className="h-4 w-4" aria-hidden="true" /> New Trip
          </Link>
        </div>
        <div className="card">
          <div className="card-body text-center py-12">
            <AlertCircle className="mx-auto h-10 w-10 text-red-400 mb-3" aria-hidden="true" />
            <p className="text-red-600 font-medium mb-1">Failed to load trips</p>
            <p className="text-navy-500 text-sm mb-4">Check your connection and try again.</p>
            <button onClick={() => refetch()} className="btn-primary">Retry</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">
            {user?.fullName ? `Welcome back, ${user.fullName.split(' ')[0]}!` : 'Dashboard'}
          </h1>
          <p className="text-navy-600 mt-1">Here's your travel overview.</p>
        </div>
        <Link to="/trips/new" className="btn-primary inline-flex items-center gap-2">
          <Plus className="h-4 w-4" aria-hidden="true" /> New Trip
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} to={card.href} className="card hover:shadow-elevated transition-shadow">
              <div className="card-body">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-navy-500">{card.label}</p>
                    <p className="text-2xl font-bold text-navy-900 mt-1">{card.value}</p>
                  </div>
                  <div className={cn('p-3 rounded-lg', card.color)}>
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Budget summary — only show if there's real data */}
      {totalBudget > 0 && (
        <div className="card">
          <div className="card-body">
            <h2 className="text-lg font-semibold text-navy-900 mb-4">Budget Overview</h2>
            <div className="grid gap-4 sm:grid-cols-3 mb-4">
              <div>
                <p className="text-sm text-navy-500">Total spent</p>
                <p className="text-xl font-bold text-navy-900 mt-1">{formatCurrency(totalSpent, 'INR')}</p>
              </div>
              <div>
                <p className="text-sm text-navy-500">Total budgeted</p>
                <p className="text-xl font-bold text-navy-900 mt-1">{formatCurrency(totalBudget, 'INR')}</p>
              </div>
              <div>
                <p className="text-sm text-navy-500">Remaining</p>
                <p className={cn('text-xl font-bold mt-1', totalBudget - totalSpent < 0 ? 'text-red-600' : 'text-green-600')}>
                  {formatCurrency(Math.abs(totalBudget - totalSpent), 'INR')}
                  {totalBudget - totalSpent < 0 ? ' over' : ' left'}
                </p>
              </div>
            </div>
            <div className="h-3 bg-navy-200 rounded-full overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all',
                  budgetUsed > 80 ? 'bg-red-500' : budgetUsed > 50 ? 'bg-yellow-500' : 'bg-green-500',
                )}
                style={{ width: `${Math.min(100, budgetUsed)}%` }}
              />
            </div>
            <p className="text-xs text-navy-500 mt-1">{budgetUsed}% of total budget used across all trips</p>
          </div>
        </div>
      )}

      {/* Trips list */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="text-lg font-semibold text-navy-900">Your Trips</h2>
          <Link to="/trips" className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
            View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {trips.length === 0 ? (
          <div className="card-body text-center py-16">
            <div className="mx-auto h-20 w-20 rounded-2xl bg-primary-50 flex items-center justify-center mb-4">
              <MapPin className="h-10 w-10 text-primary-400" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-medium text-navy-900 mb-2">No trips yet</h3>
            <p className="text-navy-500 text-sm mb-6 max-w-xs mx-auto">
              Create your first trip to start tracking expenses, inviting participants, and generating AI itineraries.
            </p>
            <Link to="/trips/new" className="btn-primary inline-flex items-center gap-2">
              <Plus className="h-4 w-4" aria-hidden="true" /> Create Your First Trip
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-navy-200">
            {trips.slice(0, 8).map((trip) => {
              const gradient = getGradient(trip.destination, trip.title);
              const budgetPct = trip.estimatedBudgetMinor
                ? Math.min(100, Math.round(((trip.totalExpensesMinor ?? 0) / trip.estimatedBudgetMinor) * 100))
                : null;

              return (
                <Link
                  key={trip.id}
                  to={`/trips/${trip.id}`}
                  className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 hover:bg-navy-50 transition-colors"
                >
                  {/* Gradient thumbnail */}
                  <div className={cn('relative h-14 w-14 rounded-xl bg-gradient-to-br flex-shrink-0 overflow-hidden', gradient)}>
                    {trip.coverImageUrl && (
                      <img
                        src={trip.coverImageUrl}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <MapPin className="h-6 w-6 text-white/70" aria-hidden="true" />
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                      <h3 className="font-semibold text-navy-900">{trip.title}</h3>
                      <StatusBadge status={trip.status} />
                    </div>
                    <p className="text-sm text-navy-500">{trip.destination}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-navy-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" aria-hidden="true" />
                        {trip.participantCount} people
                      </span>
                    </div>
                    {budgetPct !== null && <BudgetBar used={budgetPct} />}
                  </div>

                  {/* Amount */}
                  <div className="text-right flex-shrink-0">
                    <p className="font-semibold text-navy-900">
                      {formatCurrency(trip.totalExpensesMinor ?? 0, trip.currency)}
                    </p>
                    <p className="text-xs text-navy-500">{trip.expenseCount ?? 0} expenses</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link to="/trips/new" className="card p-5 hover:shadow-elevated transition-shadow flex items-center gap-4">
          <div className="p-3 rounded-xl bg-primary-100">
            <Plus className="h-6 w-6 text-primary-600" aria-hidden="true" />
          </div>
          <div>
            <p className="font-semibold text-navy-900">New Trip</p>
            <p className="text-sm text-navy-500">Start planning</p>
          </div>
        </Link>
        <Link to="/analytics" className="card p-5 hover:shadow-elevated transition-shadow flex items-center gap-4">
          <div className="p-3 rounded-xl bg-teal-100">
            <TrendingUp className="h-6 w-6 text-teal-600" aria-hidden="true" />
          </div>
          <div>
            <p className="font-semibold text-navy-900">Analytics</p>
            <p className="text-sm text-navy-500">View spending insights</p>
          </div>
        </Link>
        <Link to="/notifications" className="card p-5 hover:shadow-elevated transition-shadow flex items-center gap-4">
          <div className="p-3 rounded-xl bg-purple-100">
            <CheckCircle className="h-6 w-6 text-purple-600" aria-hidden="true" />
          </div>
          <div>
            <p className="font-semibold text-navy-900">Notifications</p>
            <p className="text-sm text-navy-500">Check updates</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
