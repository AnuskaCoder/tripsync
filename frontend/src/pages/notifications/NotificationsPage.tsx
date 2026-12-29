import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Bell, CheckCheck, Loader2, AlertCircle, Gift, DollarSign,
  Users, Clock, CreditCard, Megaphone, Sparkles, CalendarCheck,
  PenSquare,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { notificationApi } from '@/services/notificationApi';
import { formatDateTime, cn } from '@/utils/cn';
import { Button } from '@/components/ui';

// ---------------------------------------------------------------------------
// Icon mapping per notification type
// ---------------------------------------------------------------------------

type IconEntry = { icon: React.ElementType; bg: string; text: string };

const TYPE_ICON: Record<string, IconEntry> = {
  TRIP_INVITATION:    { icon: Gift,         bg: 'bg-purple-100', text: 'text-purple-600' },
  NEW_PARTICIPANT:    { icon: Users,        bg: 'bg-teal-100',   text: 'text-teal-600'   },
  NEW_EXPENSE:        { icon: DollarSign,   bg: 'bg-green-100',  text: 'text-green-600'  },
  EXPENSE_MODIFIED:   { icon: PenSquare,    bg: 'bg-yellow-100', text: 'text-yellow-600' },
  SETTLEMENT_REMINDER:{ icon: CreditCard,   bg: 'bg-orange-100', text: 'text-orange-600' },
  PAYMENT_CONFIRMED:  { icon: CheckCheck,   bg: 'bg-green-100',  text: 'text-green-600'  },
  TRIP_ANNOUNCEMENT:  { icon: Megaphone,    bg: 'bg-blue-100',   text: 'text-blue-600'   },
  UPCOMING_ACTIVITY:  { icon: CalendarCheck,bg: 'bg-indigo-100', text: 'text-indigo-600' },
  AI_RECOMMENDATION:  { icon: Sparkles,     bg: 'bg-pink-100',   text: 'text-pink-600'   },
};

function NotificationIcon({ type, unread }: { type?: string; unread: boolean }) {
  const entry: IconEntry = (type ? TYPE_ICON[type] : undefined) ?? {
    icon: Bell,
    bg: unread ? 'bg-primary-100' : 'bg-navy-100',
    text: unread ? 'text-primary-600' : 'text-navy-500',
  };
  const Icon = entry.icon;
  return (
    <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', entry.bg)}>
      <Icon className={cn('h-5 w-5', entry.text)} aria-hidden="true" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const [page, setPage]           = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const size = 20;

  // ---- queries ----
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['notifications', page, unreadOnly],
    queryFn: () => notificationApi.getNotifications({ page, size, unreadOnly }),
  });

  const { data: unreadCountData } = useQuery({
    queryKey: ['unread-count'],
    queryFn: () => notificationApi.getUnreadCount(),
  });

  const notifications = data?.content ?? [];
  const unreadCount   = unreadCountData ?? 0;

  // ---- mutations ----
  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    },
    onError: () => toast.error('Failed to mark as read'),
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () => {
      toast.success('All notifications marked as read');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unread-count'] });
    },
    onError: () => toast.error('Failed to mark all as read'),
  });

  const handleClick = (id: string, isRead: boolean) => {
    if (!isRead) markReadMutation.mutate(id);
  };

  // ---- render ----
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-navy-900">Notifications</h1>
            {unreadCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-primary-600 text-white text-xs font-bold">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </div>
          <p className="text-navy-600 mt-1">Updates from your trips</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-navy-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => { setUnreadOnly(e.target.checked); setPage(0); }}
              className="rounded border-navy-300 text-primary-600 focus:ring-primary-500"
            />
            Unread only
          </label>

          <Button
            variant="outline"
            onClick={() => markAllMutation.mutate()}
            disabled={markAllMutation.isPending || unreadCount === 0}
            className="flex items-center gap-2"
          >
            {markAllMutation.isPending
              ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              : <CheckCheck className="h-4 w-4" aria-hidden="true" />
            }
            Mark all read
          </Button>
        </div>
      </div>

      {/* Body */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20" role="status" aria-label="Loading notifications">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        </div>
      ) : error ? (
        <div className="card text-center py-14">
          <AlertCircle className="mx-auto h-12 w-12 text-red-400 mb-4" aria-hidden="true" />
          <p className="text-navy-700 font-medium mb-1">Failed to load notifications</p>
          <p className="text-navy-500 text-sm mb-5">Check your connection and try again.</p>
          <Button onClick={() => refetch()} variant="outline">Retry</Button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="card text-center py-20">
          <Bell className="mx-auto h-14 w-14 text-navy-200 mb-4" aria-hidden="true" />
          <h3 className="text-lg font-semibold text-navy-900 mb-1">
            {unreadOnly ? 'No unread notifications' : 'All caught up'}
          </h3>
          <p className="text-navy-500 text-sm">
            {unreadOnly
              ? "You've read everything — toggle off the filter to see all."
              : "New updates from your trips will appear here."}
          </p>
        </div>
      ) : (
        <div className="card divide-y divide-navy-100 overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n.id}
              role="listitem"
              className={cn(
                'p-4 flex gap-4 cursor-pointer hover:bg-navy-50 transition-colors',
                !n.isRead && 'bg-primary-50/40',
              )}
              onClick={() => handleClick(n.id, n.isRead)}
            >
              <NotificationIcon type={n.type} unread={!n.isRead} />

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <p className={cn(
                    'font-medium leading-snug',
                    !n.isRead ? 'text-navy-900' : 'text-navy-700',
                  )}>
                    {n.title}
                  </p>
                  {!n.isRead && (
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary-600" aria-label="Unread" />
                  )}
                </div>

                <p className="text-sm text-navy-600 mt-0.5 leading-relaxed">{n.message}</p>

                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-navy-500">
                  <span>
                    <Clock className="h-3 w-3 inline mr-0.5 -mt-px" aria-hidden="true" />
                    {formatDateTime(n.createdAt)}
                  </span>

                  {n.type && (
                    <span className="px-2 py-0.5 rounded-full bg-navy-100 text-navy-600 font-medium">
                      {n.type.replace(/_/g, ' ')}
                    </span>
                  )}

                  {(n.tripId || n.referenceId) && (
                    <Link
                      to={`/trips/${n.tripId ?? n.referenceId}`}
                      className="inline-flex items-center gap-0.5 text-primary-600 hover:text-primary-700 font-medium"
                      onClick={(e) => e.stopPropagation()}
                    >
                      View trip →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            disabled={page <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-navy-600">
            Page {page + 1} of {data.totalPages}
          </span>
          <Button
            variant="outline"
            disabled={data.last || page + 1 >= data.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
