import { useQuery } from '@tanstack/react-query';
import {
  Briefcase, Plus, Calendar, Users, DollarSign, MapPin,
  TrendingUp, ArrowRight, AlertTriangle, Sparkles,
  RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate, formatCurrency, cn } from '@/utils/cn';
import { tripApi } from '@/services/tripApi';
import { useAuth } from '@/features/auth/AuthContext';
import type { TripSummary, PageResponse } from '@/types';

// ── Helpers ───────────────────────────────────────────────────────────────────

function getTripGradient(title = '', destination = '') {
  const t = `${title} ${destination}`.toLowerCase();
  if (/beach|goa|bali|maldiv|hawaii|coast|sea/.test(t))   return 'from-cyan-400 to-teal-600';
  if (/mountain|himalaya|trek|snow|hill|valley/.test(t))  return 'from-emerald-400 to-green-700';
  if (/desert|rajasthan|dubai|egypt|sahara/.test(t))       return 'from-amber-400 to-orange-600';
  if (/paris|europe|london|rome|italy/.test(t))            return 'from-violet-500 to-purple-700';
  if (/japan|tokyo|kyoto|asia/.test(t))                    return 'from-rose-400 to-pink-700';
  const opts = [
    'from-primary-500 to-primary-700',
    'from-teal-500 to-teal-700',
    'from-indigo-500 to-indigo-700',
    'from-orange-400 to-orange-600',
    'from-purple-500 to-purple-700',
  ];
  return opts[(title.charCodeAt(0) || 0) % opts.length];
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    ACTIVE:    'bg-green-100 text-green-700 border-green-200',
    DRAFT:     'bg-navy-100 text-navy-600 border-navy-200',
    COMPLETED: 'bg-teal-100 text-teal-700 border-teal-200',
    ARCHIVED:  'bg-gray-100 text-gray-600 border-gray-200',
    CANCELLED: 'bg-red-100 text-red-600 border-red-200',
  };
  return (
    <span className={cn('badge border text-2xs', map[status] ?? 'bg-navy-100 text-navy-600')}>
      {status === 'ACTIVE' && <span className="dot-green" />}
      {status}
    </span>
  );
}

function BudgetBar({ pct }: { pct: number }) {
  return (
    <div className="mt-3">
      <div className="flex justify-between text-2xs text-navy-400 mb-1">
        <span>Budget used</span>
        <span className="tabular font-medium">{pct}%</span>
      </div>
      <div className="h-1.5 bg-navy-100 rounded-full overflow-hidden">
        <div className={cn('h-full rounded-full transition-all duration-500',
          pct > 90 ? 'bg-red-500' : pct > 70 ? 'bg-amber-500' : 'bg-green-500')}
          style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
    </div>
  );
}

// ── Skeletons ─────────────────────────────────────────────────────────────────

function SkeletonCards() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[0,1,2,3].map(i => (
        <div key={i} className="card">
          <div className="card-body space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="skeleton h-3 w-20" />
                <div className="skeleton h-7 w-16" />
              </div>
              <div className="skeleton h-12 w-12 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function SkeletonTrips() {
  return (
    <div className="card divide-y divide-navy-100">
      {[0,1,2].map(i => (
        <div key={i} className="p-4 flex items-center gap-4">
          <div className="skeleton h-14 w-14 rounded-xl flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-48" />
            <div className="skeleton h-3 w-32" />
            <div className="skeleton h-1.5 w-full rounded-full" />
          </div>
          <div className="skeleton h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function DashboardPage() {
  const { user } = useAuth();

  const { data: tripsData, isLoading, error, refetch } = useQuery<PageResponse<TripSummary>>({
    queryKey: ['myTrips'],
    queryFn:  () => tripApi.getMyTrips({ size: 20, sortBy: 'updatedAt', sortDir: 'desc' }),
  });

  const trips = tripsData?.content ?? [];

  const activeCount   = trips.filter(t => t.status === 'ACTIVE').length;
  const upcomingCount = trips.filter(t => t.status === 'DRAFT').length;
  const totalSpent    = trips.reduce((s, t) => s + (t.totalExpensesMinor ?? 0), 0);
  const totalBudget   = trips.reduce((s, t) => s + (t.estimatedBudgetMinor ?? 0), 0);
  const globalPct     = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  const firstName = user?.fullName?.split(' ')[0] ?? 'there';

  if (isLoading) return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <div className="skeleton h-7 w-48 mb-2" />
          <div className="skeleton h-4 w-64" />
        </div>
        <div className="skeleton h-10 w-32 rounded-xl" />
      </div>
      <SkeletonCards />
      <SkeletonTrips />
    </div>
  );

  if (error) return (
    <div className="space-y-6">
      <div className="page-header">
        <div><h1 className="page-title">Dashboard</h1></div>
        <Link to="/trips/new" className="btn-primary"><Plus className="h-4 w-4" /> New Trip</Link>
      </div>
      <div className="card">
        <div className="card-body text-center py-14">
          <AlertTriangle className="mx-auto h-12 w-12 text-amber-400 mb-4" />
          <p className="text-navy-700 font-medium mb-1">Couldn't load your trips</p>
          <p className="text-navy-400 text-sm mb-5">Check your connection and try again.</p>
          <button onClick={() => refetch()} className="btn-outline inline-flex items-center gap-2">
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── Header ──────────────────────────────────────────── */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Good {getGreeting()}, {firstName} 👋</h1>
          <p className="page-subtitle">Here's what's happening with your trips.</p>
        </div>
        <Link to="/trips/new" className="btn-primary flex-shrink-0">
          <Plus className="h-4 w-4" /> New Trip
        </Link>
      </div>

      {/* ── Stats ───────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Active Trips',    value: String(activeCount),               icon: Briefcase,  color: 'bg-green-50 text-green-600',   href: '/trips?status=ACTIVE' },
          { label: 'Upcoming',        value: String(upcomingCount),             icon: Calendar,   color: 'bg-primary-50 text-primary-600',href: '/trips?status=DRAFT'  },
          { label: 'Total Spent',     value: formatCurrency(totalSpent, 'INR'), icon: DollarSign, color: 'bg-teal-50 text-teal-600',     href: '/analytics'          },
          { label: 'Total Trips',     value: String(trips.length),              icon: TrendingUp, color: 'bg-purple-50 text-purple-600', href: '/trips'              },
        ].map(card => {
          const Icon = card.icon;
          return (
            <Link key={card.label} to={card.href}
              className="card hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group">
              <div className="card-body">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-navy-500 uppercase tracking-wider">{card.label}</p>
                    <p className="stat-value tabular">{card.value}</p>
                  </div>
                  <div className={cn('h-11 w-11 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110', card.color)}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* ── Budget overview (only if data exists) ───────────── */}
      {totalBudget > 0 && (
        <div className="card">
          <div className="card-body">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="section-title">Overall Budget</h2>
                <p className="section-subtitle">Across all your trips</p>
              </div>
              <Link to="/analytics" className="text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1">
                Full analytics <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-3 mb-4">
              {[
                { label: 'Spent',     value: formatCurrency(totalSpent, 'INR'),              color: 'text-navy-900' },
                { label: 'Budgeted',  value: formatCurrency(totalBudget, 'INR'),             color: 'text-navy-900' },
                { label: 'Remaining', value: formatCurrency(Math.abs(totalBudget - totalSpent), 'INR'),
                  color: totalBudget >= totalSpent ? 'text-green-600' : 'text-red-600',
                  suffix: totalBudget < totalSpent ? ' over' : ' left' },
              ].map(stat => (
                <div key={stat.label}>
                  <p className="text-xs text-navy-500 mb-1">{stat.label}</p>
                  <p className={cn('text-xl font-bold tabular', stat.color)}>
                    {stat.value}{stat.suffix ?? ''}
                  </p>
                </div>
              ))}
            </div>
            <div className="h-2.5 bg-navy-100 rounded-full overflow-hidden">
              <div className={cn('h-full rounded-full transition-all duration-700',
                globalPct > 90 ? 'bg-red-500' : globalPct > 70 ? 'bg-amber-500' : 'bg-green-500')}
                style={{ width: `${Math.min(100, globalPct)}%` }} />
            </div>
            <p className="text-xs text-navy-400 mt-1.5">{globalPct}% of total budget used</p>
          </div>
        </div>
      )}

      {/* ── Trips list ──────────────────────────────────────── */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <div>
            <h2 className="section-title">Your Trips</h2>
            <p className="section-subtitle">{trips.length} trip{trips.length !== 1 ? 's' : ''} total</p>
          </div>
          <Link to="/trips" className="text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {trips.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <MapPin className="h-7 w-7 text-navy-400" />
            </div>
            <h3 className="text-base font-semibold text-navy-900 mb-1">No trips yet</h3>
            <p className="text-navy-500 text-sm mb-6 max-w-xs mx-auto">
              Create your first trip to start tracking expenses, inviting people, and generating AI itineraries.
            </p>
            <Link to="/trips/new" className="btn-primary inline-flex">
              <Plus className="h-4 w-4" /> Create First Trip
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-navy-100">
            {trips.slice(0, 8).map(trip => {
              const gradient = getTripGradient(trip.title, trip.destination);
              const pct = trip.estimatedBudgetMinor
                ? Math.min(100, Math.round(((trip.totalExpensesMinor ?? 0) / trip.estimatedBudgetMinor) * 100))
                : null;
              return (
                <Link key={trip.id} to={`/trips/${trip.id}`}
                  className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 hover:bg-navy-50/60 transition-colors group">
                  {/* Thumbnail */}
                  <div className={cn('relative h-14 w-14 sm:h-16 sm:w-16 rounded-xl flex-shrink-0 overflow-hidden bg-gradient-to-br', gradient)}>
                    {trip.coverImageUrl
                      ? <img src={trip.coverImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
                      : <MapPin className="absolute inset-0 m-auto h-6 w-6 text-white/60" />
                    }
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                      <h3 className="font-semibold text-navy-900 group-hover:text-primary-700 transition-colors">{trip.title}</h3>
                      <StatusBadge status={trip.status} />
                    </div>
                    <p className="text-sm text-navy-500 flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />{trip.destination}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-navy-400">
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(trip.startDate)} – {formatDate(trip.endDate)}</span>
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" />{trip.participantCount} people</span>
                    </div>
                    {pct !== null && <BudgetBar pct={pct} />}
                  </div>

                  {/* Amount */}
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-navy-900 tabular">{formatCurrency(trip.totalExpensesMinor ?? 0, trip.currency)}</p>
                    <p className="text-xs text-navy-400">{trip.expenseCount ?? 0} expenses</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Quick actions ────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { to: '/trips/new',    icon: Plus,       label: 'New Trip',       sub: 'Start planning',     color: 'bg-primary-50 text-primary-600' },
          { to: '/analytics',    icon: TrendingUp, label: 'Analytics',      sub: 'View insights',      color: 'bg-teal-50 text-teal-600'       },
          { to: '/notifications',icon: Sparkles,   label: 'Notifications',  sub: 'Check updates',      color: 'bg-purple-50 text-purple-600'   },
        ].map(item => {
          const Icon = item.icon;
          return (
            <Link key={item.label} to={item.to}
              className="card hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group">
              <div className="card-body flex items-center gap-4">
                <div className={cn('h-11 w-11 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110', item.color)}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-navy-900">{item.label}</p>
                  <p className="text-xs text-navy-400">{item.sub}</p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
