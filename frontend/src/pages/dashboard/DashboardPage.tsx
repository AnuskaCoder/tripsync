import { Briefcase, Plus, Calendar, Users, DollarSign, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate, formatCurrency, cn } from '@/utils/cn';

interface TripSummary {
  id: string;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  currency: string;
  estimatedBudgetMinor?: number;
  status: string;
  participantCount: number;
  expenseCount: number;
  totalExpensesMinor: number;
}

const mockTrips: TripSummary[] = [
  {
    id: '1',
    title: 'Kerala Backwaters',
    destination: 'Alleppey, Kerala',
    startDate: '2025-01-15',
    endDate: '2025-01-20',
    currency: 'INR',
    estimatedBudgetMinor: 5000000,
    status: 'ACTIVE',
    participantCount: 4,
    expenseCount: 12,
    totalExpensesMinor: 3200000,
  },
  {
    id: '2',
    title: 'Himalayan Trek',
    destination: 'Manali, Himachal Pradesh',
    startDate: '2025-03-10',
    endDate: '2025-03-18',
    currency: 'INR',
    estimatedBudgetMinor: 8000000,
    status: 'DRAFT',
    participantCount: 6,
    expenseCount: 0,
    totalExpensesMinor: 0,
  },
];

const stats = [
  { label: 'Active Trips', value: '2', icon: Briefcase, color: 'text-primary-600 bg-primary-100' },
  { label: 'Upcoming', value: '1', icon: Calendar, color: 'text-teal-600 bg-teal-100' },
  { label: 'Total Spent', value: '₹32,000', icon: DollarSign, color: 'text-green-600 bg-green-100' },
  { label: 'Total Participants', value: '10', icon: Users, color: 'text-orange-600 bg-orange-100' },
];

export function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Dashboard</h1>
          <p className="text-navy-600 mt-1">Welcome back! Here's an overview of your trips.</p>
        </div>
        <Link to="/trips/new" className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Trip
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card">
              <div className="card-body">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-navy-500">{stat.label}</p>
                    <p className="text-2xl font-bold text-navy-900 mt-1">{stat.value}</p>
                  </div>
                  <div className={cn('p-3 rounded-lg', stat.color)}>
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Trips List */}
      <div className="card">
        <div className="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-lg font-semibold text-navy-900">Your Trips</h2>
          <Link to="/trips" className="text-sm text-primary-600 hover:text-primary-700 font-medium">
            View all
          </Link>
        </div>
        <div className="divide-y divide-navy-200">
          {mockTrips.map((trip) => (
            <Link
              key={trip.id}
              to={`/trips/${trip.id}`}
              className="card-body flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 hover:bg-navy-50 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className={cn(
                  'flex h-12 w-12 items-center justify-center rounded-lg',
                  trip.status === 'ACTIVE' ? 'bg-green-100' : 'bg-navy-100'
                )}>
                  <MapPin className={cn('h-6 w-6', trip.status === 'ACTIVE' ? 'text-green-600' : 'text-navy-600')} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-semibold text-navy-900">{trip.title}</h3>
                  <p className="text-sm text-navy-500">{trip.destination}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm text-navy-600">
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  {trip.participantCount} people
                </span>
                <span className="flex items-center gap-1">
                  <DollarSign className="h-4 w-4" aria-hidden="true" />
                  {formatCurrency(trip.totalExpensesMinor, trip.currency)}
                </span>
                <span
                  className={cn(
                    'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                    trip.status === 'ACTIVE' ? 'bg-green-100 text-green-700' :
                    trip.status === 'DRAFT' ? 'bg-navy-100 text-navy-700' :
                    'bg-gray-100 text-gray-700'
                  )}
                >
                  {trip.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
        {mockTrips.length === 0 && (
          <div className="card-body text-center py-12">
            <Briefcase className="mx-auto h-12 w-12 text-navy-300 mb-4" aria-hidden="true" />
            <h3 className="text-lg font-medium text-navy-900 mb-2">No trips yet</h3>
            <p className="text-navy-600 mb-6">Start planning your next adventure</p>
            <Link to="/trips/new" className="btn-primary inline-flex">
              <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
              Create Your First Trip
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}