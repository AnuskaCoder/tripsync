import { useQuery } from '@tanstack/react-query';
import { MapPin, Clock, Plus, MoreVertical, Edit, Trash2, GripVertical, Sun, Moon, Star, CheckCircle, AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { formatDate, formatCurrency, cn } from '@/utils/cn';
import { aiApi } from '@/services/aiApi';
import { useParams } from 'react-router-dom';
import type { TripItinerary } from '@/types';

const categoryColors: Record<string, string> = {
  Accommodation: 'bg-blue-100 text-blue-700',
  Sightseeing: 'bg-green-100 text-green-700',
  Food: 'bg-orange-100 text-orange-700',
  Activities: 'bg-purple-100 text-purple-700',
  Cultural: 'bg-pink-100 text-pink-700',
  Nature: 'bg-teal-100 text-teal-700',
  Entertainment: 'bg-indigo-100 text-indigo-700',
  Wellness: 'bg-emerald-100 text-emerald-700',
  Rest: 'bg-gray-100 text-gray-700',
  Transport: 'bg-yellow-100 text-yellow-700',
};

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'Food': return <Sun className="h-5 w-5" />;
    case 'Accommodation': return <Moon className="h-5 w-5" />;
    case 'Activities': return <Star className="h-5 w-5" />;
    case 'Sightseeing': return <MapPin className="h-5 w-5" />;
    case 'Rest': return <CheckCircle className="h-5 w-5" />;
    default: return <MapPin className="h-5 w-5" />;
  }
};

const getCategoryBadge = (category: string) => (
  <span className={cn('px-2 py-0.5 rounded text-xs font-medium', categoryColors[category] || 'bg-navy-100 text-navy-700')}>
    {category}
  </span>
);

function ItinerarySkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((dayNum) => (
        <div key={dayNum} className="card overflow-hidden animate-pulse">
          <div className="card-header flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-navy-100 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="h-4 w-24 bg-navy-200 rounded" />
                <div className="h-3 w-32 bg-navy-200 rounded mt-2" />
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm text-navy-600">
              <div className="h-4 w-24 bg-navy-200 rounded" />
              <div className="h-4 w-24 bg-navy-200 rounded" />
              <div className="h-5 w-5 bg-navy-200 rounded" />
            </div>
          </div>
          <div className="divide-y divide-navy-200 bg-navy-50/50">
            {[1, 2, 3].map((actIdx) => (
              <div key={actIdx} className="p-4 flex items-start gap-4">
                <div className="flex flex-col items-center gap-1 flex-shrink-0">
                  <div className="h-4 w-10 bg-navy-200 rounded" />
                  <div className="h-8 w-px bg-navy-200" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-navy-200 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="h-4 w-48 bg-navy-200 rounded" />
                      <div className="h-3 w-64 bg-navy-200 rounded mt-2" />
                      <div className="flex flex-wrap items-center gap-3 mt-2">
                        <div className="h-3 w-32 bg-navy-200 rounded" />
                        <div className="h-3 w-32 bg-navy-200 rounded" />
                        <div className="h-4 w-20 bg-navy-200 rounded" />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 bg-navy-200 rounded" />
                  <div className="h-8 w-8 bg-navy-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function TripItineraryPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const [expandedDays, setExpandedDays] = useState<Set<number>>(new Set());

  const { data: itinerary, isLoading, error, refetch } = useQuery<TripItinerary>({
    queryKey: ['activeItinerary', tripId],
    queryFn: () => aiApi.getActiveItinerary(tripId!),
    enabled: !!tripId,
    retry: 1,
  });

  const days = itinerary?.days || [];

  const toggleDay = (dayNumber: number) => {
    setExpandedDays(prev => {
      const next = new Set(prev);
      if (next.has(dayNumber)) next.delete(dayNumber);
      else next.add(dayNumber);
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Itinerary</h1>
            <p className="text-navy-600 mt-1">Day-by-day schedule for your trip</p>
          </div>
          <button className="btn-primary" disabled>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Activity
          </button>
        </div>
        <ItinerarySkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Itinerary</h1>
            <p className="text-navy-600 mt-1">Day-by-day schedule for your trip</p>
          </div>
          <button className="btn-primary" onClick={() => refetch()}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
        <div className="card text-center py-16">
          <AlertTriangle className="mx-auto h-12 w-12 text-red-500 mb-4" aria-hidden="true" />
          <h3 className="text-lg font-medium text-navy-900 mb-2">Failed to load itinerary</h3>
          <p className="text-navy-600 mb-6">Please try again or generate a new itinerary.</p>
          <button className="btn-primary" onClick={() => refetch()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!itinerary || days.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Itinerary</h1>
            <p className="text-navy-600 mt-1">Day-by-day schedule for your trip</p>
          </div>
          <button className="btn-primary" onClick={() => { /* TODO: trigger generation */ }}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Generate Itinerary
          </button>
        </div>
        <div className="card text-center py-16">
          <MapPin className="mx-auto h-12 w-12 text-navy-300 mb-4" aria-hidden="true" />
          <h3 className="text-lg font-medium text-navy-900 mb-2">No itinerary yet</h3>
          <p className="text-navy-600 mb-6">Create your day-by-day schedule</p>
          <button className="btn-primary">
            <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
            Generate Itinerary
          </button>
        </div>
      </div>
    );
  }

  // Auto-expand first day if no days are expanded
  if (expandedDays.size === 0 && days.length > 0) {
    setExpandedDays(new Set([days[0].dayNumber]));
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Itinerary</h1>
          <p className="text-navy-600 mt-1">Day-by-day schedule for your trip</p>
        </div>
        <button className="btn-primary" disabled>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Activity
        </button>
      </div>

      {/* Itinerary Days */}
      <div className="space-y-4">
        {days.map((day) => {
          const isExpanded = expandedDays.has(day.dayNumber);
          const totalCost = day.activities?.reduce((sum, a) => sum + (a.estimatedCostMinor || 0), 0) || 0;
          const activityCount = day.activities?.length || 0;

          return (
            <div key={day.id} className="card overflow-hidden">
              <button
                onClick={() => toggleDay(day.dayNumber)}
                className="card-header flex items-center justify-between gap-4 w-full text-left"
                aria-expanded={isExpanded}
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-100 flex-shrink-0">
                    <span className="text-xl font-bold text-primary-600">Day {day.dayNumber}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold text-navy-900">Day {day.dayNumber}</h3>
                      <span className="text-sm text-navy-500">{formatDate(day.date)}</span>
                    </div>
                    {day.notes && <p className="text-sm text-navy-500 mt-1">{day.notes}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm text-navy-600">
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    {activityCount} activities
                  </span>
                  {totalCost > 0 && (
                    <span className="font-medium text-navy-900">
                      {formatCurrency(totalCost, 'INR')}
                    </span>
                  )}
                  <span className={cn('transition-transform', isExpanded ? 'rotate-180' : '')}>
                    <GripVertical className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
              </button>

              {isExpanded && (
                <div className="divide-y divide-navy-200 bg-navy-50/50">
                  {day.activities?.map((activity, index) => (
                    <div key={activity.id} className="p-4 flex items-start gap-4 hover:bg-white transition-colors">
                      <div className="flex flex-col items-center gap-1 flex-shrink-0">
                        <span className="text-sm font-medium text-navy-900 w-10 text-right">{index + 1}</span>
                        <div className="h-8 w-px bg-navy-200" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-3">
                          <div className={cn('p-2 rounded-lg flex-shrink-0', categoryColors[activity.category || ''] || 'bg-navy-100 text-navy-700')}>
                            {getCategoryIcon(activity.category || '')}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium text-navy-900">{activity.title}</h4>
                              {activity.isFlexible && <span className="px-1.5 py-0.5 rounded text-xs bg-yellow-100 text-yellow-700">Flexible</span>}
                              {activity.priority === 1 && <span className="px-1.5 py-0.5 rounded text-xs bg-red-100 text-red-700">High</span>}
                            </div>
                            {activity.description && <p className="text-sm text-navy-600 mt-1">{activity.description}</p>}
                            <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-navy-500">
                              {activity.startTime && activity.endTime && (
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                  {activity.startTime} - {activity.endTime}
                                </span>
                              )}
                              {activity.location && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                  {activity.location}
                                </span>
                              )}
                              {activity.estimatedCostMinor && activity.estimatedCostMinor > 0 && (
                                <span className="flex items-center gap-1 font-medium text-navy-700">
                                  {formatCurrency(activity.estimatedCostMinor, 'INR')}
                                </span>
                              )}
                              {activity.category && getCategoryBadge(activity.category)}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button className="btn-ghost p-2" aria-label="Edit activity"><Edit className="h-4 w-4" /></button>
                        <button className="btn-ghost p-2 text-red-600 hover:bg-red-50" aria-label="Delete activity"><Trash2 className="h-4 w-4" /></button>
                        <MoreVertical className="h-5 w-5 text-navy-400" aria-hidden="true" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}