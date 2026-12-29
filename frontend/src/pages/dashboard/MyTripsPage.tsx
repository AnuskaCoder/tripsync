import { useState, useEffect, useCallback } from 'react';
import { Briefcase, Plus, Search, Filter, Calendar, Users, DollarSign, MapPin, MoreVertical } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { formatDate, formatCurrency, cn } from '@/utils/cn';
import { tripApi } from '@/services/tripApi';
import type { TripSummary } from '@/types';

const statusOptions = ['ALL', 'DRAFT', 'ACTIVE', 'COMPLETED', 'ARCHIVED'];

export function MyTripsPage() {
  const [trips, setTrips] = useState<TripSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [pagination, setPagination] = useState({ page: 0, size: 20, totalElements: 0, totalPages: 0 });

  const loadTrips = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await tripApi.getMyTrips({
        page: pagination.page,
        size: pagination.size,
      });
      setTrips(response.content);
      setPagination(prev => ({
        ...prev,
        totalElements: response.totalElements,
        totalPages: response.totalPages,
      }));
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
    const matchesSearch = trip.title.toLowerCase().includes(search.toLowerCase()) ||
      trip.destination.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || trip.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const StatusBadge = ({ status, className: extraClassName }: { status: string; className?: string }) => (
    <span className={cn(
      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
      extraClassName,
      status === 'ACTIVE' ? 'bg-green-100 text-green-700' :
      status === 'DRAFT' ? 'bg-navy-100 text-navy-700' :
      status === 'COMPLETED' ? 'bg-teal-100 text-teal-700' :
      status === 'ARCHIVED' ? 'bg-gray-100 text-gray-700' :
      'bg-yellow-100 text-yellow-700'
    )}>
      {status}
    </span>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">My Trips</h1>
          <p className="text-navy-600 mt-1">Manage and explore all your trips</p>
        </div>
        <Link to="/trips/new" className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Trip
        </Link>
      </div>

      {/* Search & Filters */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-navy-400" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search trips..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-navy-400" aria-hidden="true" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="input w-auto"
              >
                {statusOptions.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1 border border-navy-200 rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={cn('p-2 rounded transition-colors', viewMode === 'grid' ? 'bg-navy-100 text-navy-700' : 'text-navy-400 hover:text-navy-600')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
              >
                <div className="grid grid-cols-2 gap-1 w-5 h-5">
                  <div className="bg-navy-300 rounded" /><div className="bg-navy-300 rounded" />
                  <div className="bg-navy-300 rounded" /><div className="bg-navy-300 rounded" />
                </div>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn('p-2 rounded transition-colors', viewMode === 'list' ? 'bg-navy-100 text-navy-700' : 'text-navy-400 hover:text-navy-600')}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
              >
                <div className="flex flex-col gap-1 w-5 h-5">
                  <div className="flex gap-1"><div className="w-1/4 bg-navy-300 rounded h-1" /><div className="w-3/4 bg-navy-300 rounded h-1" /></div>
                  <div className="flex gap-1"><div className="w-1/4 bg-navy-300 rounded h-1" /><div className="w-3/4 bg-navy-300 rounded h-1" /></div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Trips Grid/List */}
      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-40 bg-navy-200 rounded-t-xl" />
              <div className="card-body space-y-4">
                <div className="h-4 bg-navy-200 rounded w-3/4" />
                <div className="h-4 bg-navy-200 rounded w-1/2" />
                <div className="h-4 bg-navy-200 rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredTrips.length > 0 ? (
        <div className={cn(viewMode === 'grid' ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-4')}>
          {filteredTrips.map((trip) => {
            if (viewMode === 'grid') {
              return (
                <Link key={trip.id} to={`/trips/${trip.id}`} className="card overflow-hidden hover:shadow-elevated transition-shadow group">
                  <div className="relative h-40 bg-navy-100 overflow-hidden">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <MapPin className="h-12 w-12 text-navy-300" aria-hidden="true" />
                    </div>
                    <div className="absolute top-3 right-3">
                      <StatusBadge status={trip.status} />
                    </div>
                  </div>
                  <div className="card-body">
                    <h3 className="font-semibold text-navy-900 mb-1">{trip.title}</h3>
                    <p className="text-sm text-navy-500 flex items-center gap-1 mb-3">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {trip.destination}
                    </p>
                    <div className="flex items-center gap-4 text-sm text-navy-600 mb-4">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {trip.participantCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-navy-100">
                      <span className="font-medium text-navy-900">
                        {formatCurrency(trip.totalExpensesMinor, trip.currency)}
                      </span>
                      <span className="text-sm text-navy-500">
                        {trip.expenseCount} expenses
                      </span>
                    </div>
                  </div>
                </Link>
              );
            }

            return (
              <Link key={trip.id} to={`/trips/${trip.id}`} className="card overflow-hidden hover:bg-navy-50 transition-colors">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4">
                  <div className="relative h-20 w-32 sm:h-24 sm:w-36 flex-shrink-0 rounded-lg overflow-hidden bg-navy-100">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <MapPin className="h-8 w-8 text-navy-300" aria-hidden="true" />
                    </div>
                    <StatusBadge status={trip.status} className="absolute top-2 right-2" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-navy-900 truncate">{trip.title}</h3>
                    <p className="text-sm text-navy-500 flex items-center gap-1 mt-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {trip.destination}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-sm text-navy-600 mt-2">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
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
                  </div>
                  <div className="flex items-center gap-2 sm:ml-auto">
                    <MoreVertical className="h-5 w-5 text-navy-400" aria-hidden="true" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="card text-center py-16">
          <Briefcase className="mx-auto h-12 w-12 text-navy-300 mb-4" aria-hidden="true" />
          <h3 className="text-lg font-medium text-navy-900 mb-2">
            {search || statusFilter !== 'ALL' ? 'No trips found' : 'No trips yet'}
          </h3>
          <p className="text-navy-600 mb-6">
            {search || statusFilter !== 'ALL'
              ? 'Try adjusting your search or filters'
              : 'Start planning your next adventure'}
          </p>
          {(!search && statusFilter === 'ALL') && (
            <Link to="/trips/new" className="btn-primary inline-flex">
              <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
              Create Your First Trip
            </Link>
          )}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
            disabled={pagination.page === 0}
            className="btn-outline btn-sm"
          >
            Previous
          </button>
          <span className="text-sm text-navy-600">
            Page {pagination.page + 1} of {pagination.totalPages}
          </span>
          <button
            onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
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