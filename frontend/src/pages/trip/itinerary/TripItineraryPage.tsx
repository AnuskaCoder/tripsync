import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, Clock, Plus, Edit, Trash2, GripVertical, Sun, Moon, Star, CheckCircle, AlertTriangle, RefreshCw, Sparkles, Loader2 } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { formatDate, formatCurrency, cn } from '@/utils/cn';
import { aiApi, type ActivityPayload } from '@/services/aiApi';
import { useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, Button, Input, Label, Textarea, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui';
import type { TripItinerary, ItineraryActivity } from '@/types';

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
  const queryClient = useQueryClient();
  const [expandedDays, setExpandedDays] = useState<Set<number>>(new Set());
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [targetDayId, setTargetDayId] = useState<string>('');
  const [editingActivity, setEditingActivity] = useState<ItineraryActivity | null>(null);
  const [activityForm, setActivityForm] = useState<ActivityPayload>({
    title: '',
    description: '',
    location: '',
    startTime: '09:00',
    endTime: '11:00',
    estimatedCostMinor: 0,
    category: 'Sightseeing',
    priority: 2,
  });

  const { data: itinerary, isLoading, error, refetch } = useQuery<TripItinerary>({
    queryKey: ['activeItinerary', tripId],
    queryFn: () => aiApi.getActiveItinerary(tripId!),
    enabled: !!tripId,
    retry: 1,
  });

  const { data: versions = [] } = useQuery<TripItinerary[]>({
    queryKey: ['itineraries', tripId],
    queryFn: () => aiApi.getItineraries(tripId!),
    enabled: !!tripId,
  });

  const generateMutation = useMutation({
    mutationFn: () => aiApi.generateItinerary(tripId!, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeItinerary', tripId] });
      queryClient.invalidateQueries({ queryKey: ['itineraries', tripId] });
      toast.success('Itinerary generated');
    },
    onError: () => toast.error('Failed to generate itinerary. Ensure an AI provider key is configured or create a manual itinerary.'),
  });

  const createManualMutation = useMutation({
    mutationFn: () => aiApi.createManualItinerary(tripId!, 'Custom Itinerary'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeItinerary', tripId] });
      queryClient.invalidateQueries({ queryKey: ['itineraries', tripId] });
      toast.success('Manual itinerary created');
    },
    onError: () => toast.error('Failed to create manual itinerary'),
  });

  const activateMutation = useMutation({
    mutationFn: (itineraryId: string) => aiApi.activateItinerary(tripId!, itineraryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeItinerary', tripId] });
      toast.success('Itinerary version activated');
    },
    onError: () => toast.error('Failed to switch itinerary version'),
  });

  const saveActivityMutation = useMutation({
    mutationFn: async () => {
      if (!itinerary) return;
      if (editingActivity) {
        return aiApi.updateActivity(tripId!, itinerary.id, editingActivity.id, activityForm);
      }
      return aiApi.addActivity(tripId!, itinerary.id, targetDayId, activityForm);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeItinerary', tripId] });
      setActivityModalOpen(false);
      setEditingActivity(null);
      toast.success(editingActivity ? 'Activity updated' : 'Activity added');
    },
    onError: () => toast.error('Failed to save activity'),
  });

  const deleteActivityMutation = useMutation({
    mutationFn: (activityId: string) => aiApi.deleteActivity(tripId!, itinerary!.id, activityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeItinerary', tripId] });
      toast.success('Activity deleted');
    },
    onError: () => toast.error('Failed to delete activity'),
  });

  const regenerateDayMutation = useMutation({
    mutationFn: (dayId: string) => aiApi.regenerateDay(tripId!, itinerary!.id, dayId, 'Refresh remaining activities'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeItinerary', tripId] });
      toast.success('Day regenerated');
    },
    onError: () => toast.error('Failed to regenerate day'),
  });

  const checkInMutation = useMutation({
    mutationFn: (activityId: string) => aiApi.checkInActivity(tripId!, activityId, 'Checked in'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeItinerary', tripId] });
      toast.success('Checked in to activity');
    },
    onError: () => toast.error('Failed to check in'),
  });

  const days = useMemo(() => itinerary?.days || [], [itinerary?.days]);

  useEffect(() => {
    if (expandedDays.size === 0 && days.length > 0) {
      setExpandedDays(new Set([days[0].dayNumber]));
    }
  }, [days, expandedDays.size]);

  const openAddActivity = (dayId: string) => {
    setEditingActivity(null);
    setTargetDayId(dayId);
    setActivityForm({
      title: '',
      description: '',
      location: '',
      startTime: '09:00',
      endTime: '11:00',
      estimatedCostMinor: 0,
      category: 'Sightseeing',
      priority: 2,
    });
    setActivityModalOpen(true);
  };

  const openEditActivity = (dayId: string, activity: ItineraryActivity) => {
    setEditingActivity(activity);
    setTargetDayId(dayId);
    setActivityForm({
      title: activity.title,
      description: activity.description || '',
      location: activity.location || '',
      startTime: activity.startTime || '09:00',
      endTime: activity.endTime || '11:00',
      estimatedCostMinor: activity.estimatedCostMinor || 0,
      category: activity.category || 'Sightseeing',
      priority: activity.priority || 2,
    });
    setActivityModalOpen(true);
  };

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
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => createManualMutation.mutate()} disabled={createManualMutation.isPending}>
              <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
              Create Blank Itinerary
            </Button>
            <Button onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending}>
              {generateMutation.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" aria-hidden="true" />}
              Generate AI Itinerary
            </Button>
          </div>
        </div>
        <div className="card text-center py-16">
          <MapPin className="mx-auto h-12 w-12 text-navy-300 mb-4" aria-hidden="true" />
          <h3 className="text-lg font-medium text-navy-900 mb-2">No itinerary yet</h3>
          <p className="text-navy-600 mb-6">Create your day-by-day schedule with AI or start manually</p>
          <div className="flex justify-center gap-3">
            <Button variant="outline" onClick={() => createManualMutation.mutate()} disabled={createManualMutation.isPending}>
              Create Blank
            </Button>
            <Button onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending}>
              <Sparkles className="h-4 w-4 mr-2" aria-hidden="true" />
              Generate Itinerary
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Itinerary</h1>
          <p className="text-navy-600 mt-1">Day-by-day schedule for your trip</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {versions.length > 1 && (
            <Select value={itinerary.id} onValueChange={(id) => activateMutation.mutate(id)}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Version" />
              </SelectTrigger>
              <SelectContent>
                {versions.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    Version {v.version}{v.isActive ? ' (Active)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button variant="outline" onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending}>
            <Sparkles className="h-4 w-4 mr-1" aria-hidden="true" />
            New AI Version
          </Button>
          <Button onClick={() => days[0] && openAddActivity(days[0].id)} disabled={days.length === 0}>
            <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
            Add Activity
          </Button>
        </div>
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
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => checkInMutation.mutate(activity.id)}
                          aria-label="Check in to activity"
                          title="Check in"
                        >
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditActivity(day.id, activity)}
                          aria-label="Edit activity"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => deleteActivityMutation.mutate(activity.id)}
                          aria-label="Delete activity"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  <div className="p-3 bg-white flex justify-between items-center">
                    <Button variant="ghost" size="sm" onClick={() => openAddActivity(day.id)}>
                      <Plus className="h-4 w-4 mr-1" />
                      Add Activity to Day {day.dayNumber}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => regenerateDayMutation.mutate(day.id)}
                      disabled={regenerateDayMutation.isPending}
                    >
                      <RefreshCw className="h-4 w-4 mr-1" />
                      Regenerate Day
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Dialog open={activityModalOpen} onOpenChange={setActivityModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingActivity ? 'Edit Activity' : 'Add Activity'}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveActivityMutation.mutate();
            }}
            className="space-y-4"
          >
            <div>
              <Label>Title</Label>
              <Input
                value={activityForm.title}
                onChange={(e) => setActivityForm((f) => ({ ...f, title: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label>Location</Label>
              <Input
                value={activityForm.location || ''}
                onChange={(e) => setActivityForm((f) => ({ ...f, location: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start Time</Label>
                <Input
                  type="time"
                  value={activityForm.startTime || ''}
                  onChange={(e) => setActivityForm((f) => ({ ...f, startTime: e.target.value }))}
                />
              </div>
              <div>
                <Label>End Time</Label>
                <Input
                  type="time"
                  value={activityForm.endTime || ''}
                  onChange={(e) => setActivityForm((f) => ({ ...f, endTime: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Category</Label>
                <Select
                  value={activityForm.category || 'Sightseeing'}
                  onValueChange={(v) => setActivityForm((f) => ({ ...f, category: v }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.keys(categoryColors).map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Estimated Cost</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={(activityForm.estimatedCostMinor || 0) / 100}
                  onChange={(e) =>
                    setActivityForm((f) => ({
                      ...f,
                      estimatedCostMinor: Math.round((parseFloat(e.target.value) || 0) * 100),
                    }))
                  }
                />
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={activityForm.description || ''}
                onChange={(e) => setActivityForm((f) => ({ ...f, description: e.target.value }))}
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setActivityModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveActivityMutation.isPending}>
                {saveActivityMutation.isPending ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}