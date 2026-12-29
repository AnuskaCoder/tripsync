import { useQuery } from '@tanstack/react-query';
import { BarChart2, MapPin, Calendar, DollarSign, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { tripApi } from '@/services/tripApi';
import { formatCurrency, formatDate } from '@/utils/cn';
import type { TripSummary } from '@/types';

export function GlobalAnalyticsPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['globalAnalyticsTrips'],
    queryFn: () => tripApi.getMyTrips({ size: 50, sortBy: 'updatedAt', sortDir: 'desc' }),
  });

  const trips: TripSummary[] = data?.content ?? [];
  const totalSpent = trips.reduce((sum, t) => sum + (t.totalExpensesMinor || 0), 0);
  const totalBudget = trips.reduce((sum, t) => sum + (t.estimatedBudgetMinor || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Analytics</h1>
        <p className="text-navy-600 mt-1">Spending insights across all your trips — pick a trip for its detailed analytics.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card"><div className="card-body">
          <p className="text-sm text-navy-500">Trips</p>
          <p className="text-2xl font-bold text-navy-900 mt-1 flex items-center gap-2"><BarChart2 className="h-6 w-6 text-primary-600" aria-hidden="true" />{trips.length}</p>
        </div></div>
        <div className="card"><div className="card-body">
          <p className="text-sm text-navy-500">Total Spent</p>
          <p className="text-2xl font-bold text-navy-900 mt-1 flex items-center gap-2"><DollarSign className="h-6 w-6 text-green-600" aria-hidden="true" />{formatCurrency(totalSpent, 'INR')}</p>
        </div></div>
        <div className="card"><div className="card-body">
          <p className="text-sm text-navy-500">Total Budgeted</p>
          <p className="text-2xl font-bold text-navy-900 mt-1">{formatCurrency(totalBudget, 'INR')}</p>
        </div></div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary-600" /></div>
      ) : error ? (
        <div className="card text-center py-12">
          <p className="text-red-600">Failed to load trips.</p>
          <button className="btn-primary mt-4" onClick={() => refetch()}>Retry</button>
        </div>
      ) : trips.length === 0 ? (
        <div className="card text-center py-16">
          <BarChart2 className="mx-auto h-12 w-12 text-navy-300 mb-4" aria-hidden="true" />
          <h3 className="text-lg font-medium text-navy-900 mb-2">No trips yet</h3>
          <p className="text-navy-600 mb-6">Create a trip to see its analytics here.</p>
          <Link to="/trips/new" className="btn-primary">Create Trip</Link>
        </div>
      ) : (
        <div className="card divide-y divide-navy-200">
          {trips.map((trip) => (
            <div key={trip.id} className="card-body flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-navy-100">
                  <MapPin className="h-6 w-6 text-navy-600" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-semibold text-navy-900">{trip.title}</h3>
                  <p className="text-sm text-navy-500 flex items-center gap-1 mt-0.5">
                    {trip.destination}
                    {trip.startDate && <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" aria-hidden="true" />{formatDate(trip.startDate)} – {formatDate(trip.endDate)}</span>}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm text-navy-600">
                <span>{trip.expenseCount} expenses</span>
                <span>{formatCurrency(trip.totalExpensesMinor || 0, trip.currency || 'INR')} spent</span>
                {trip.estimatedBudgetMinor ? <span>of {formatCurrency(trip.estimatedBudgetMinor, trip.currency || 'INR')} budget</span> : null}
                <Link to={`/trips/${trip.id}/analytics`} className="btn-primary">View Analytics</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
