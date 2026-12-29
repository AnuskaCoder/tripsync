import { useState, useEffect, useCallback } from 'react';
import {
  Briefcase, Plus, Search, Calendar, Users, DollarSign,
  MapPin, MoreVertical, Filter,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { formatDate, formatCurrency, cn } from '@/utils/cn';
import { tripApi } from '@/services/tripApi';
import type { TripSummary, TripStatus } from '@/types';

// ---------------------------------------------------------------------------
// Status tabs config
// ---------------------------------------------------------------------------

type TabValue = 'ALL' | TripStatus;

const STATUS_TABS: { label: string; value: TabValue }[] = [
  { label: 'All',       value: 'ALL'       },
  { label: 'Active',    value: 'ACTIVE'    },
  { label: 'Upcoming',  value: 'DRAFT'     },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Archived',  value: 'ARCHIVED'  },
];

const STATUS_EMPTY: Record<TabValue, string> = {
  ALL:       'Start planning your next adventure.',
  ACTIVE:    'No active trips right now.',
  DRAFT:     'No upcoming trips planned.',
  COMPLETED: 'No completed trips yet.',
  ARCHIVED:  'No archived trips.',
  CANCELLED: 'No cancelled trips.',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getGradient(destination: string, title: string): string {
  const text = `${destination} ${title}`.toLowerCase();
  if (/beach|coast|sea|ocean|goa|maldiv|bali|hawaii/.test(text))
    return 'from-cyan-400 via-teal-500 to-teal-700';
  if (/mountain|hill|himala|alps|trek|snow|valley/.test(text))
    return 'from-green-400 via-emerald-500 to-emerald-800';
  if (/desert|rajasthan|sahara|dubai|egypt/.test(text))
    return 'from-amber-400 via-orange-500 to-orange-700';
  if (/forest|jungle|wildlife|safari/.test(text))
    return 'from-lime-400 via-green-600 to-green-900';
  return 'from-navy-600 via-primary-700 to-primary-900';
}

function StatusBadge({ status, className: extra }: { status: string; className?: string }) {
  return (
    <span className={cn(
      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
      status === 'ACTIVE'    ? 'bg-green-100 text-green-700'  :
      status === 'DRAFT'     ? 'bg-navy-100 text-navy-700'    :
      status === 'COMPLETED' ? 'bg-teal-100 text-teal-700'    :
      status === 'ARCHIVED'  ? 'bg-gray-100 text-gray-700'    :
      status === 'CANCELLED' ? 'bg-red-100 text-red-600'      :
                               'bg-yellow-100 text-yellow-700',
      extra,
    )}>
      {status}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Trip card
// ---------------------------------------------------------------------------

function TripCard({ trip }: { trip: TripSummary }) {
  const gradient = getGradient(trip.destination, trip.title);
  const budgetUsed = trip.estimatedBudgetMinor
    ? Math.min(100, Math.round((trip.totalExpensesMinor / trip.estimatedBudgetMinor) * 100))
    : null;

  return (
    <Link
      to={`/trips/${trip.id}`}
      className="card overflow-hidden hover:shadow-elevated transition-shadow group flex flex-col"
    >
      {/* Cover */}
      <div className="relative h-40 overflow-hidden">
        {trip.coverImageUrl ? (
          <div
            className="absolute inset-0 bg-cover bg-center group-hover:scale-105 transition-transform duration-300"
            style={{ backgroundImage: `url(${trip.coverImageUrl})` }}
          />
        ) : (
          <div className={cn('absolute inset-0 bg-gradient-to-br', gradient)} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
          <p className="text-white font-semibold text-sm drop-shadow flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {trip.destination}
          </p>
          <StatusBadge status={trip.status} />
        </div>
      </div>

      {/* Body */}
      <div className="card-body flex-1 flex flex-col gap-3">
        <h3 className="font-semibold text-navy-900 leading-snug">{trip.title}</h3>

        <div className="flex flex-wrap items-center gap-3 text-sm text-navy-600">
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {trip.participantCount}
          </span>
        </div>

        {/* Budget progress bar */}
        {budgetUsed !== null && (
          <div>
            <div className="flex justify-between text-xs text-navy-500 mb-1">
              <span>Budget</span>
              <span>{budgetUsed}%</span>
            </div>
            <div className="h-1.5 bg-navy-200 rounded-full overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all',
                  budgetUsed > 80 ? 'bg-red-500' : budgetUsed > 50 ? 'bg-yellow-500' : 'bg-green-500',
                )}
                style={{ width: `${budgetUsed}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-navy-100 mt-auto">
          <span className="font-medium text-navy-900 text-sm">
            {formatCurrency(trip.totalExpensesMinor, trip.currency)}
          </span>
          <span className="text-xs text-navy-500">
            {trip.expenseCount} {trip.expenseCount === 1 ? 'expense' : 'expenses'}
          </span>
        </div>
      </div>
    </Link>
  );
}

// ---------------------------------------------------------------------------
// Trip list row
// ---------------------------------------------------------------------------

function TripRow({ trip }: { trip: TripSummary }) {
  const gradient = getGradient(trip.destination, trip.title);
  const budgetUsed = trip.estimatedBudgetMinor
    ? Math.min(100, Math.round((trip.totalExpensesMinor / trip.estimatedBudgetMinor) * 100))
    : null;

  return (
    <Link
      to={`/trips/${trip.id}`}
      className="card overflow-hidden hover:bg-navy-50 transition-colors"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4">
        {/* Thumbnail */}
        <div className="relative h-20 w-32 sm:h-24 sm:w-36 shrink-0 rounded-lg overflow-hidden">
          {trip.coverImageUrl ? (
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${trip.coverImageUrl})` }}
            />
          ) : (
            <div className={cn('absolute inset-0 bg-gradient-to-br', gradient)} />
          )}
          <StatusBadge status={trip.status} className="absolute top-2 right-2" />
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-navy-900 truncate">{trip.title}</h3>
          <p className="text-sm text-navy-500 flex items-center gap-1 mt-0.5">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {trip.destination}
          </p>

          <div className="flex flex-wrap items-center gap-4 text-sm text-navy-600 mt-2">
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
            </span>
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {trip.participantCount} people
            </span>
            <span className="flex items-center gap-1">
              <DollarSign className="h-3.5 w-3.5" aria-hidden="true" />
              {formatCurrency(trip.totalExpensesMinor, trip.currency)}
            </span>
          </div>

          {budgetUsed !== null && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-navy-200 rounded-full overflow-hidden max-w-xs">
                <div
                  className={cn(
                    'h-full rounded-full',
                    budgetUsed > 80 ? 'bg-red-500' : budgetUsed > 50 ? 'bg-yellow-500' : 'bg-green-500',
                  )}
                  style={{ width: `${budgetUsed}%` }}
                />
              </div>
              <span className="text-xs text-navy-500">{budgetUsed}% of budget</span>
            </div>
          )}
        </div>

        <MoreVertical className="h-5 w-5 text-navy-400 shrink-0 sm:ml-2" aria-hidden="true" />
      </div>
    </Link>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export function MyTripsPage() {
  const [trips, setTrips]           = useState<TripSummary[]>([]);
  const [isLoading, setIsLoading]   = useState(true);
  const [search, setSearch]         = useState('');
  const [activeTab, setActiveTab]   = useState<TabValue>('ALL');
  const [viewMode, setViewMode]     = useState<'grid' | 'list'>('grid');
  const [pagination, setPagination] = useState({ page: 0, size: 20, totalPages: 0 });

  const loadTrips = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await tripApi.getMyTrips({ page: pagination.page, size: pagination.size });
      setTrips(response.content);
      setPagination((prev) => ({ ...prev, totalPages: response.totalPages }));
    } catch {
      toast.error('Failed to load trips');
    } finally {
      setIsLoading(false);
    }
  }, [pagination.page, pagination.size]);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);

  const filteredTrips = trips.filter((trip) => {
    const matchesSearch =
      trip.title.toLowerCase().includes(search.toLowerCase()) ||
      trip.destination.toLowerCase().includes(search.toLowerCase());
    const matchesTab = activeTab === 'ALL' || trip.status === activeTab;
    return matchesSearch && matchesTab;
  });

  const emptyMessage = search
    ? 'No trips match your search.'
    : STATUS_EMPTY[activeTab] ?? 'No trips found.';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">My Trips</h1>
          <p className="text-navy-600 mt-1">Manage and explore all your trips</p>
        </div>
        <Link to="/trips/new" className="btn-primary inline-flex items-center gap-2">
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Trip
        </Link>
      </div>

      {/* Status Tabs */}
      <div className="flex overflow-x-auto gap-1 border-b border-navy-200 pb-0 -mb-px">
        {STATUS_TABS.map((tab) => {
          const count = tab.value === 'ALL'
            ? trips.length
            : trips.filter((t) => t.status === tab.value).length;
          return (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={cn(
                'flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                activeTab === tab.value
                  ? 'border-primary-600 text-primary-700'
                  : 'border-transparent text-navy-600 hover:text-navy-900 hover:border-navy-300',
              )}
            >
              {tab.label}
              {count > 0 && (
                <span className={cn(
                  'rounded-full px-1.5 py-0.5 text-xs font-medium',
                  activeTab === tab.value ? 'bg-primary-100 text-primary-700' : 'bg-navy-100 text-navy-600',
                )}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search + View toggle */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-400" aria-hidden="true" />
          <input
            type="text"
            placeholder="Search trips by name or destination…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9 w-full"
          />
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-1 border border-navy-200 rounded-lg p-1 self-start">
          <button
            onClick={() => setViewMode('grid')}
            className={cn(
              'p-2 rounded transition-colors',
              viewMode === 'grid' ? 'bg-navy-100 text-navy-700' : 'text-navy-400 hover:text-navy-600',
            )}
            aria-label="Grid view"
            aria-pressed={viewMode === 'grid'}
          >
            {/* 2×2 grid icon */}
            <div className="grid grid-cols-2 gap-0.5 w-4 h-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="bg-current rounded-sm" />
              ))}
            </div>
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={cn(
              'p-2 rounded transition-colors',
              viewMode === 'list' ? 'bg-navy-100 text-navy-700' : 'text-navy-400 hover:text-navy-600',
            )}
            aria-label="List view"
            aria-pressed={viewMode === 'list'}
          >
            <Filter className="h-4 w-4 rotate-90" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className={cn(viewMode === 'grid' ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-4')}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-40 bg-navy-200 rounded-t-xl" />
              <div className="card-body space-y-3">
                <div className="h-4 bg-navy-200 rounded w-3/4" />
                <div className="h-3 bg-navy-200 rounded w-1/2" />
                <div className="h-3 bg-navy-200 rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredTrips.length > 0 ? (
        <div className={cn(viewMode === 'grid' ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-4')}>
          {filteredTrips.map((trip) =>
            viewMode === 'grid'
              ? <TripCard key={trip.id} trip={trip} />
              : <TripRow  key={trip.id} trip={trip} />,
          )}
        </div>
      ) : (
        <div className="card text-center py-16">
          <Briefcase className="mx-auto h-12 w-12 text-navy-300 mb-4" aria-hidden="true" />
          <h3 className="text-lg font-medium text-navy-900 mb-2">
            {search ? 'No trips found' : `No ${activeTab !== 'ALL' ? activeTab.toLowerCase() : ''} trips`}
          </h3>
          <p className="text-navy-500 text-sm mb-6">{emptyMessage}</p>
          {!search && activeTab === 'ALL' && (
            <Link to="/trips/new" className="btn-primary inline-flex items-center gap-2">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Your First Trip
            </Link>
          )}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
            disabled={pagination.page === 0}
            className="btn-outline btn-sm"
          >
            Previous
          </button>
          <span className="text-sm text-navy-600">
            Page {pagination.page + 1} of {pagination.totalPages}
          </span>
          <button
            onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
            disabled={pagination.page >= pagination.totalPages - 1}
            className="btn-outline btn-sm"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
