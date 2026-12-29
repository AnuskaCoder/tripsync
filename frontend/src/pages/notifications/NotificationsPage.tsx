import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { notificationApi } from '@/services/notificationApi';
import { formatDateTime, cn } from '@/utils/cn';
import { Button } from '@/components/ui';

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const size = 20;

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['notifications', page, unreadOnly],
    queryFn: () => notificationApi.getNotifications({ page, size, unreadOnly }),
  });

  const notifications = data?.content ?? [];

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Notifications</h1>
          <p className="text-navy-600 mt-1">Updates from your trips</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-navy-700">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => { setUnreadOnly(e.target.checked); setPage(0); }}
            />
            Unread only
          </label>
          <Button variant="outline" onClick={() => markAllMutation.mutate()} disabled={markAllMutation.isPending}>
            <CheckCheck className="h-4 w-4 mr-2" aria-hidden="true" />
            Mark all read
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        </div>
      ) : error ? (
        <div className="card text-center py-12">
          <p className="text-red-600">Failed to load notifications.</p>
          <Button className="mt-4" onClick={() => refetch()}>Retry</Button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="card text-center py-16">
          <Bell className="mx-auto h-12 w-12 text-navy-300 mb-4" aria-hidden="true" />
          <h3 className="text-lg font-medium text-navy-900 mb-2">No notifications</h3>
          <p className="text-navy-600">You&apos;re all caught up.</p>
        </div>
      ) : (
        <div className="card divide-y divide-navy-200">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={cn('p-4 flex gap-4 cursor-pointer hover:bg-navy-50', !n.isRead && 'bg-primary-50/50')}
              onClick={() => handleClick(n.id, n.isRead)}
            >
              <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', !n.isRead ? 'bg-primary-100' : 'bg-navy-100')}>
                <Bell className={cn('h-5 w-5', !n.isRead ? 'text-primary-600' : 'text-navy-500')} aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4">
                  <p className={cn('font-medium', !n.isRead ? 'text-navy-900' : 'text-navy-700')}>{n.title}</p>
                  {!n.isRead && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary-600" aria-label="Unread" />}
                </div>
                <p className="text-sm text-navy-600 mt-0.5">{n.message}</p>
                <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-navy-500">
                  <span>{formatDateTime(n.createdAt)}</span>
                  {n.type && <span className="px-2 py-0.5 rounded bg-navy-100 text-navy-700">{n.type}</span>}
                  {(n.tripId || n.referenceId) && (
                    <Link
                      to={n.tripId ? `/trips/${n.tripId}` : `/trips/${n.referenceId}`}
                      className="text-primary-600 hover:text-primary-700 font-medium"
                      onClick={(e) => e.stopPropagation()}
                    >
                      View trip
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button variant="outline" disabled={page <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>Previous</Button>
          <span className="text-sm text-navy-600">Page {page + 1} of {data.totalPages}</span>
          <Button variant="outline" disabled={data.last || page + 1 >= data.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
