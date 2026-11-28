import { Outlet, Link, useLocation, useParams } from 'react-router-dom';
import { ChevronLeft, Home, MapPin, DollarSign, Users, Bot, Images, BarChart2, Settings, MoreHorizontal } from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { cn } from '@/utils/cn';
import { tripApi } from '@/services/tripApi';
import type { TripSummary } from '@/types';

interface TripLayoutProps {
  tripTitle?: string;
}

export function TripLayout({ tripTitle }: TripLayoutProps) {
  const location = useLocation();
  const { tripId } = useParams<{ tripId: string }>();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [trip, setTrip] = useState<TripSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (tripId) {
      loadTrip();
    }
  }, [tripId]);

  const loadTrip = async () => {
    try {
      setIsLoading(true);
      const data = await tripApi.getTrip(tripId!);
      setTrip(data);
    } catch (error) {
      toast.error('Failed to load trip');
    } finally {
      setIsLoading(false);
    }
  };

  const navigation = [
    { name: 'Overview', href: `/trips/${tripId}`, icon: Home },
    { name: 'Itinerary', href: `/trips/${tripId}/itinerary`, icon: MapPin },
    { name: 'Expenses', href: `/trips/${tripId}/expenses`, icon: DollarSign },
    { name: 'Settlements', href: `/trips/${tripId}/settlements`, icon: Users },
    { name: 'AI Copilot', href: `/trips/${tripId}/ai-copilot`, icon: Bot },
    { name: 'Memories', href: `/trips/${tripId}/memories`, icon: Images },
    { name: 'Analytics', href: `/trips/${tripId}/analytics`, icon: BarChart2 },
    { name: 'Participants', href: `/trips/${tripId}/participants`, icon: Settings },
  ];

  const isActive = (href: string) => location.pathname === href || location.pathname.startsWith(href + '/');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-navy-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy-50">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Trip Sidebar */}
      <aside
        id="trip-sidebar"
        className={cn(
          'fixed top-0 left-0 z-50 h-full w-64 bg-white border-r border-navy-200 transform transition-transform duration-300 lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-label="Trip navigation"
      >
        <div className="flex h-full flex-col">
          {/* Trip Header */}
          <div className="flex h-16 items-center justify-between px-4 border-b border-navy-200">
            <Link to="/dashboard" className="flex items-center gap-2 lg:hidden" aria-label="Back to dashboard">
              <ChevronLeft className="h-5 w-5 text-navy-500" aria-hidden="true" />
            </Link>
            <div className="flex-1 min-w-0 lg:px-2">
              <p className="text-xs font-medium text-navy-500 truncate">TRIP WORKSPACE</p>
              <h1 className="text-sm font-semibold text-navy-900 truncate">{trip?.title || tripTitle || 'Trip'}</h1>
            </div>
            <button
              className="lg:hidden p-2 rounded-lg text-navy-500 hover:bg-navy-100"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Trip sections">
            <ul className="space-y-1" role="list">
              {navigation.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <li key={item.name}>
                    <Link
                      to={item.href}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                        active
                          ? 'bg-primary-50 text-primary-700'
                          : 'text-navy-600 hover:bg-navy-100 hover:text-navy-900'
                      )}
                      aria-current={active ? 'page' : undefined}
                    >
                      <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                      {item.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Trip Actions */}
          <div className="border-t border-navy-200 p-4">
            <div className="space-y-2">
              <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-navy-600 hover:bg-navy-100 hover:text-navy-900">
                <MoreHorizontal className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                Trip Settings
              </button>
              <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700">
                Leave Trip
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-navy-200 bg-white px-4 shadow-sm lg:px-6">
          <button
            className="lg:hidden p-2 rounded-lg text-navy-500 hover:bg-navy-100"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open trip navigation"
            aria-expanded={sidebarOpen}
            aria-controls="trip-sidebar"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>

          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-sm text-navy-500 hover:text-navy-700 lg:hidden"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Dashboard
          </Link>

          <div className="flex-1" />

          <div className="flex items-center gap-2">
            <Link
              to="/dashboard"
              className="hidden px-3 py-1.5 text-sm font-medium text-navy-600 hover:text-navy-900 lg:flex"
            >
              All Trips
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 lg:p-6" id="main-content" role="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}