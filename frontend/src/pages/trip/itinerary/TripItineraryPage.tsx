import { MapPin, Clock, Calendar, Plus, MoreVertical, Edit, Trash2, GripVertical, Sun, Moon, Star, CheckCircle, AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { formatDate, formatCurrency, cn } from '@/utils/cn';

interface Activity {
  id: string;
  title: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  estimatedCostMinor?: number;
  category: string;
  priority: number;
  isFlexible: boolean;
  dayNumber: number;
  date: string;
}

interface ItineraryDay {
  dayNumber: number;
  date: string;
  activities: Activity[];
  notes?: string;
}

const mockItinerary: ItineraryDay[] = [
  {
    dayNumber: 1,
    date: '2025-01-15',
    notes: 'Arrival day - check into houseboat',
    activities: [
      { id: '1', title: 'Check-in to Houseboat', description: 'Board the premium houseboat at Alleppey jetty', location: 'Alleppey Jetty', startTime: '14:00', endTime: '15:00', estimatedCostMinor: 0, category: 'Accommodation', priority: 1, isFlexible: false, dayNumber: 1, date: '2025-01-15' },
      { id: '2', title: 'Backwater Cruise', description: 'Scenic cruise through Vembanad Lake', location: 'Vembanad Lake', startTime: '15:30', endTime: '18:00', estimatedCostMinor: 0, category: 'Sightseeing', priority: 1, isFlexible: false, dayNumber: 1, date: '2025-01-15' },
      { id: '3', title: 'Sunset Dinner on Deck', description: 'Traditional Kerala dinner prepared by onboard chef', location: 'Houseboat', startTime: '19:30', endTime: '21:00', estimatedCostMinor: 0, category: 'Food', priority: 2, isFlexible: true, dayNumber: 1, date: '2025-01-15' },
    ],
  },
  {
    dayNumber: 2,
    date: '2025-01-16',
    notes: 'Full day exploration',
    activities: [
      { id: '4', title: 'Sunrise Canoe Ride', description: 'Early morning canoe through narrow canals', location: 'Kuttanad Canals', startTime: '06:00', endTime: '08:00', estimatedCostMinor: 80000, category: 'Activities', priority: 1, isFlexible: false, dayNumber: 2, date: '2025-01-16' },
      { id: '5', title: 'Village Walk', description: 'Walk through paddy fields and local villages', location: 'Kuttanad', startTime: '09:00', endTime: '11:00', estimatedCostMinor: 0, category: 'Sightseeing', priority: 2, isFlexible: true, dayNumber: 2, date: '2025-01-16' },
      { id: '6', title: 'Toddy Tapping Demo', description: 'Watch traditional toddy tapping process', location: 'Local Farm', startTime: '11:30', endTime: '12:30', estimatedCostMinor: 50000, category: 'Cultural', priority: 3, isFlexible: true, dayNumber: 2, date: '2025-01-16' },
      { id: '7', title: 'Lunch at Local Home', description: 'Authentic Kerala sadya meal', location: 'Local Family Home', startTime: '13:00', endTime: '15:00', estimatedCostMinor: 150000, category: 'Food', priority: 1, isFlexible: false, dayNumber: 2, date: '2025-01-16' },
      { id: '8', title: 'Afternoon Rest', description: 'Free time on houseboat', location: 'Houseboat', startTime: '15:00', endTime: '17:00', estimatedCostMinor: 0, category: 'Rest', priority: 4, isFlexible: true, dayNumber: 2, date: '2025-01-16' },
      { id: '9', title: 'Kathakali Performance', description: 'Traditional dance drama show', location: 'Alleppey Cultural Center', startTime: '19:00', endTime: '21:00', estimatedCostMinor: 200000, category: 'Entertainment', priority: 2, isFlexible: false, dayNumber: 2, date: '2025-01-16' },
    ],
  },
  {
    dayNumber: 3,
    date: '2025-01-17',
    notes: 'Day trip to Kumarakom',
    activities: [
      { id: '10', title: 'Kumarakom Bird Sanctuary', description: 'Bird watching at the sanctuary', location: 'Kumarakom', startTime: '08:00', endTime: '11:00', estimatedCostMinor: 100000, category: 'Nature', priority: 1, isFlexible: false, dayNumber: 3, date: '2025-01-17' },
      { id: '11', title: 'Houseboat Lunch', description: 'Lunch while cruising to Kumarakom', location: 'Houseboat', startTime: '12:30', endTime: '14:00', estimatedCostMinor: 0, category: 'Food', priority: 1, isFlexible: false, dayNumber: 3, date: '2025-01-17' },
      { id: '12', title: 'Ayurvedic Spa', description: 'Traditional Kerala massage', location: 'Kumarakom Resort', startTime: '15:00', endTime: '17:00', estimatedCostMinor: 300000, category: 'Wellness', priority: 2, isFlexible: true, dayNumber: 3, date: '2025-01-17' },
    ],
  },
];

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

export function TripItineraryPage() {
  const [expandedDays, setExpandedDays] = useState<Set<number>>(new Set([1, 2, 3]));

  const toggleDay = (dayNumber: number) => {
    setExpandedDays(prev => {
      const next = new Set(prev);
      if (next.has(dayNumber)) next.delete(dayNumber);
      else next.add(dayNumber);
      return next;
    });
  };

  const getCategoryBadge = (category: string) => (
    <span className={cn('px-2 py-0.5 rounded text-xs font-medium', categoryColors[category] || 'bg-navy-100 text-navy-700')}>
      {category}
    </span>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Itinerary</h1>
          <p className="text-navy-600 mt-1">Day-by-day schedule for your trip</p>
        </div>
        <button className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Activity
        </button>
      </div>

      {/* Itinerary Days */}
      <div className="space-y-4">
        {mockItinerary.map((day) => {
          const isExpanded = expandedDays.has(day.dayNumber);
          const totalCost = day.activities.reduce((sum, a) => sum + (a.estimatedCostMinor || 0), 0);
          const activityCount = day.activities.length;

          return (
            <div key={day.dayNumber} className="card overflow-hidden">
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
                  {day.activities.map((activity, index) => (
                    <div key={activity.id} className="p-4 flex items-start gap-4 hover:bg-white transition-colors">
                      <div className="flex flex-col items-center gap-1 flex-shrink-0">
                        <span className="text-sm font-medium text-navy-900 w-10 text-right">{index + 1}</span>
                        <div className="h-8 w-px bg-navy-200" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-3">
                          <div className={cn('p-2 rounded-lg flex-shrink-0', categoryColors[activity.category] || 'bg-navy-100 text-navy-700')}>
                            {activity.category === 'Food' && <Sun className="h-5 w-5" />}
                            {activity.category === 'Accommodation' && <Moon className="h-5 w-5" />}
                            {activity.category === 'Activities' && <Star className="h-5 w-5" />}
                            {activity.category === 'Sightseeing' && <MapPin className="h-5 w-5" />}
                            {activity.category === 'Rest' && <CheckCircle className="h-5 w-5" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium text-navy-900">{activity.title}</h4>
                              {activity.isFlexible && <span className="px-1.5 py-0.5 rounded text-xs bg-yellow-100 text-yellow-700">Flexible</span>}
                              {activity.priority === 1 && <span className="px-1.5 py-0.5 rounded text-xs bg-red-100 text-red-700">High</span>}
                            </div>
                            {activity.description && <p className="text-sm text-navy-600 mt-1">{activity.description}</p>}
                            <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-navy-500">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                {activity.startTime} - {activity.endTime}
                              </span>
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                {activity.location}
                              </span>
                              {activity.estimatedCostMinor && activity.estimatedCostMinor > 0 && (
                                <span className="flex items-center gap-1 font-medium text-navy-700">
                                  {formatCurrency(activity.estimatedCostMinor, 'INR')}
                                </span>
                              )}
                              {getCategoryBadge(activity.category)}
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

      {mockItinerary.length === 0 && (
        <div className="card text-center py-16">
          <MapPin className="mx-auto h-12 w-12 text-navy-300 mb-4" aria-hidden="true" />
          <h3 className="text-lg font-medium text-navy-900 mb-2">No itinerary yet</h3>
          <p className="text-navy-600 mb-6">Create your day-by-day schedule</p>
          <button className="btn-primary">
            <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
            Add First Activity
          </button>
        </div>
      )}
    </div>
  );
}