import { Outlet, Link, useLocation, useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Home, MapPin, DollarSign, Users, Bot, Images, BarChart2, Settings, Pencil, Copy, XCircle, Archive, LogOut, Share2, Megaphone } from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { cn } from '@/utils/cn';
import { tripApi, type TripAnnouncement } from '@/services/tripApi';
import type { Trip } from '@/types';
import { useAuth } from '@/features/auth/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, Button, Input, Textarea } from '@/components/ui';
import { api } from '@/services/api';

interface TripLayoutProps {
  tripTitle?: string;
}

export function TripLayout({ tripTitle }: TripLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { tripId } = useParams<{ tripId: string }>();
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', destination: '', description: '', startDate: '', endDate: '', budget: '', currency: 'INR' });

  const [shareOpen, setShareOpen] = useState(false);
  const [shareEnabled, setShareEnabled] = useState(false);
  const [shareToken, setShareToken] = useState<string | null>(null);

  const [annOpen, setAnnOpen] = useState(false);
  const [announcements, setAnnouncements] = useState<TripAnnouncement[]>([]);
  const [annLoading, setAnnLoading] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [isOrganizer, setIsOrganizer] = useState(false);

  useEffect(() => {
    if (tripId) loadTrip();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId]);

  const loadTrip = async () => {
    try {
      setIsLoading(true);
      const data = await tripApi.getTrip(tripId!);
      setTrip(data);
      const shareInfo = data as Trip & { shareEnabled?: boolean; shareToken?: string; isPublic?: boolean };
      if (typeof shareInfo.shareEnabled === 'boolean') setShareEnabled(shareInfo.shareEnabled);
      if (typeof shareInfo.isPublic === 'boolean') setShareEnabled(shareInfo.isPublic);
      if (shareInfo.shareToken) setShareToken(shareInfo.shareToken);
      setEditForm({
        title: data.title || '',
        destination: data.destination || '',
        description: data.description || '',
        startDate: data.startDate || '',
        endDate: data.endDate || '',
        budget: data.estimatedBudgetMinor ? String(data.estimatedBudgetMinor / 100) : '',
        currency: data.currency || 'INR',
      });
      const isCreator = !!user?.id && data.creatorId === user.id;
      setIsOrganizer(isCreator);
      if (user?.id && !isCreator) {
        try {
          const parts = await tripApi.getParticipants(tripId!, { size: 100 });
          const me = (parts.content || []).find((p) => p.userId === user.id);
          if (me?.role === 'CREATOR' || me?.role === 'ORGANIZER') setIsOrganizer(true);
        } catch { /* keep creator check only */ }
      }
      if (isCreator) setIsOrganizer(true);
    } catch {
      toast.error('Failed to load trip');
    } finally {
      setIsLoading(false);
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error('Could not copy link');
    }
  };

  const handleEditSave = async () => {
    if (!tripId) return;
    setBusy(true);
    try {
      const updated = await tripApi.updateTrip(tripId, {
        title: editForm.title,
        destination: editForm.destination,
        description: editForm.description || undefined,
        startDate: editForm.startDate || undefined,
        endDate: editForm.endDate || undefined,
        currency: editForm.currency as Trip['currency'],
        estimatedBudgetMinor: editForm.budget ? Math.round(parseFloat(editForm.budget) * 100) : undefined,
      });
      setTrip(updated);
      toast.success('Trip updated');
      setEditOpen(false);
    } catch {
      toast.error('Failed to update trip');
    } finally { setBusy(false); }
  };

  const handleDuplicate = async () => {
    if (!tripId || !confirm('Duplicate this trip?')) return;
    setBusy(true);
    try {
      const created = await tripApi.duplicateTrip(tripId);
      toast.success('Trip duplicated');
      if (created?.id) navigate(`/trips/${created.id}`);
      else navigate('/trips');
    } catch { toast.error('Failed to duplicate trip'); } finally { setBusy(false); }
  };

  const handleCancel = async () => {
    if (!tripId || !confirm('Cancel this trip? This will mark it as cancelled.')) return;
    setBusy(true);
    try {
      const updated = await tripApi.cancelTrip(tripId);
      if (updated) setTrip(updated);
      toast.success('Trip cancelled');
      loadTrip();
    } catch { toast.error('Failed to cancel trip'); } finally { setBusy(false); }
  };

  const handleArchive = async () => {
    if (!tripId || !confirm('Archive (delete) this trip?')) return;
    setBusy(true);
    try {
      await tripApi.deleteTrip(tripId);
      toast.success('Trip archived');
      navigate('/trips');
    } catch { toast.error('Failed to archive trip'); } finally { setBusy(false); }
  };

  const handleLeave = async () => {
    if (!tripId || !confirm('Leave this trip?')) return;
    setBusy(true);
    try {
      if (typeof tripApi.leaveTrip === 'function') {
        await tripApi.leaveTrip(tripId);
      } else {
        await api.delete(`/v1/trips/${tripId}/participants/me`);
      }
      toast.success('You left the trip');
      navigate('/trips');
    } catch {
      try {
        await api.delete(`/v1/trips/${tripId}/participants/me`);
        toast.success('You left the trip');
        navigate('/trips');
      } catch { toast.error('Failed to leave trip'); }
    } finally { setBusy(false); }
  };

  const handleShareToggle = async (enabled: boolean) => {
    if (!tripId) return;
    setBusy(true);
    try {
      const res = await tripApi.setShareEnabled(tripId, enabled);
      setShareEnabled(res.shareEnabled ?? res.enabled ?? enabled);
      setShareToken(res.shareToken || null);
      toast.success(enabled ? 'Sharing enabled' : 'Sharing disabled');
      if (enabled) {
        await copyText(`${window.location.origin}/trips/${tripId}`, 'Trip link');
      }
    } catch { toast.error('Failed to update sharing'); } finally { setBusy(false); }
  };

  const loadAnnouncements = async () => {
    if (!tripId) return;
    setAnnLoading(true);
    try {
      const list = await tripApi.getAnnouncements(tripId);
      setAnnouncements(list);
    } catch { toast.error('Failed to load announcements'); } finally { setAnnLoading(false); }
  };

  const openAnnouncements = () => { setAnnOpen(true); loadAnnouncements(); };

  const handlePostAnnouncement = async () => {
    if (!tripId || !annTitle.trim() || !annMessage.trim()) { toast.error('Title and message are required'); return; }
    setBusy(true);
    try {
      const created = await tripApi.createAnnouncement(tripId, { title: annTitle.trim(), message: annMessage.trim() });
      setAnnouncements((prev) => [created, ...prev]);
      setAnnTitle(''); setAnnMessage('');
      toast.success('Announcement posted');
    } catch { toast.error('Failed to post announcement'); } finally { setBusy(false); }
  };

  const tripLink = tripId ? `${window.location.origin}/trips/${tripId}` : '';
  const inviteLink = tripId ? `${window.location.origin}/trips/${tripId}/participants` : '';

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

  const actionBtn = 'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-navy-600 hover:bg-navy-100 hover:text-navy-900 disabled:opacity-50';

  return (
    <div className="min-h-screen bg-navy-50">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      )}
      <aside id="trip-sidebar" className={cn('fixed top-0 left-0 z-50 h-full w-64 bg-white border-r border-navy-200 transform transition-transform duration-300 lg:translate-x-0', sidebarOpen ? 'translate-x-0' : '-translate-x-full')} aria-label="Trip navigation">
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between px-4 border-b border-navy-200">
            <Link to="/dashboard" className="flex items-center gap-2 lg:hidden" aria-label="Back to dashboard">
              <ChevronLeft className="h-5 w-5 text-navy-500" aria-hidden="true" />
            </Link>
            <div className="flex-1 min-w-0 lg:px-2">
              <p className="text-xs font-medium text-navy-500 truncate">TRIP WORKSPACE</p>
              <h1 className="text-sm font-semibold text-navy-900 truncate">{trip?.title || tripTitle || 'Trip'}</h1>
            </div>
            <button className="lg:hidden p-2 rounded-lg text-navy-500 hover:bg-navy-100" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Trip sections">
            <ul className="space-y-1" role="list">
              {navigation.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <li key={item.name}>
                    <Link to={item.href} className={cn('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors', active ? 'bg-primary-50 text-primary-700' : 'text-navy-600 hover:bg-navy-100 hover:text-navy-900')} aria-current={active ? 'page' : undefined}>
                      <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                      {item.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="border-t border-navy-200 p-4">
            <div className="space-y-1">
              <button className={actionBtn} onClick={() => setEditOpen(true)} disabled={busy}><Pencil className="h-4 w-4 flex-shrink-0" aria-hidden="true" /> Edit Trip</button>
              <button className={actionBtn} onClick={() => setShareOpen(true)} disabled={busy}><Share2 className="h-4 w-4 flex-shrink-0" aria-hidden="true" /> Share Trip</button>
              <button className={actionBtn} onClick={openAnnouncements}><Megaphone className="h-4 w-4 flex-shrink-0" aria-hidden="true" /> Announcements</button>
              <button className={actionBtn} onClick={handleDuplicate} disabled={busy}><Copy className="h-4 w-4 flex-shrink-0" aria-hidden="true" /> Duplicate Trip</button>
              <button className={actionBtn} onClick={handleCancel} disabled={busy}><XCircle className="h-4 w-4 flex-shrink-0" aria-hidden="true" /> Cancel Trip</button>
              <button className={actionBtn} onClick={handleArchive} disabled={busy}><Archive className="h-4 w-4 flex-shrink-0" aria-hidden="true" /> Archive Trip</button>
              <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50" onClick={handleLeave} disabled={busy}><LogOut className="h-4 w-4 flex-shrink-0" aria-hidden="true" /> Leave Trip</button>
            </div>
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-navy-200 bg-white px-4 shadow-sm lg:px-6">
          <button className="lg:hidden p-2 rounded-lg text-navy-500 hover:bg-navy-100" onClick={() => setSidebarOpen(true)} aria-label="Open trip navigation" aria-expanded={sidebarOpen} aria-controls="trip-sidebar">
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>
          <Link to="/dashboard" className="flex items-center gap-2 text-sm text-navy-500 hover:text-navy-700 lg:hidden">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Dashboard
          </Link>
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            <button className="hidden sm:flex btn-secondary items-center gap-2" onClick={openAnnouncements}><Megaphone className="h-4 w-4" aria-hidden="true" /> Announcements</button>
            <button className="flex btn-secondary items-center gap-2" onClick={() => setShareOpen(true)}><Share2 className="h-4 w-4" aria-hidden="true" /> Share</button>
            <Link to="/dashboard" className="hidden px-3 py-1.5 text-sm font-medium text-navy-600 hover:text-navy-900 lg:flex">All Trips</Link>
          </div>
        </header>
        <main className="p-4 lg:p-6" id="main-content" role="main">
          <Outlet />
        </main>
      </div>

      {/* Edit Trip Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader><DialogTitle>Edit Trip</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><label className="label" htmlFor="edit-title">Title</label><Input id="edit-title" value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} /></div>
            <div><label className="label" htmlFor="edit-dest">Destination</label><Input id="edit-dest" value={editForm.destination} onChange={(e) => setEditForm({ ...editForm, destination: e.target.value })} /></div>
            <div><label className="label" htmlFor="edit-desc">Description</label><Textarea id="edit-desc" value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="edit-start">Start date</label><Input id="edit-start" type="date" value={editForm.startDate} onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })} /></div>
              <div><label className="label" htmlFor="edit-end">End date</label><Input id="edit-end" type="date" value={editForm.endDate} onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="edit-budget">Budget ({editForm.currency})</label><Input id="edit-budget" type="number" min="0" step="0.01" value={editForm.budget} onChange={(e) => setEditForm({ ...editForm, budget: e.target.value })} /></div>
              <div><label className="label" htmlFor="edit-currency">Currency</label>
                <select id="edit-currency" className="input" value={editForm.currency} onChange={(e) => setEditForm({ ...editForm, currency: e.target.value })}>
                  <option value="INR">INR</option><option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option>
                </select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleEditSave} disabled={busy}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader><DialogTitle>Share Trip</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <label className="flex items-center justify-between gap-4">
              <span><span className="font-medium text-navy-900 block">Public sharing</span><span className="text-sm text-navy-500">Allow anyone with the share link to view this trip</span></span>
              <input type="checkbox" checked={shareEnabled} disabled={busy} onChange={(e) => handleShareToggle(e.target.checked)} className="h-5 w-5" />
            </label>
            {shareToken && <p className="text-xs text-navy-500 break-all">Share token: {shareToken}</p>}
            <div>
              <p className="text-sm font-medium text-navy-900 mb-1">Trip link</p>
              <div className="flex gap-2"><Input readOnly value={tripLink} className="flex-1" /><Button variant="outline" onClick={() => copyText(tripLink, 'Trip link')}>Copy</Button></div>
            </div>
            <div>
              <p className="text-sm font-medium text-navy-900 mb-1">Invite link</p>
              <div className="flex gap-2"><Input readOnly value={inviteLink} className="flex-1" /><Button variant="outline" onClick={() => copyText(inviteLink, 'Invite link')}>Copy</Button></div>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setShareOpen(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Announcements Dialog */}
      <Dialog open={annOpen} onOpenChange={setAnnOpen}>
        <DialogContent className="sm:max-w-[560px] max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Announcements</DialogTitle></DialogHeader>
          <div className="space-y-4">
            {isOrganizer ? (
              <div className="space-y-3 border border-navy-200 rounded-lg p-4">
                <Input placeholder="Announcement title" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} />
                <Textarea placeholder="Message for the group" value={annMessage} onChange={(e) => setAnnMessage(e.target.value)} />
                <div className="flex justify-end"><Button onClick={handlePostAnnouncement} disabled={busy || !annTitle.trim() || !annMessage.trim()}>Post Announcement</Button></div>
              </div>
            ) : (
              <p className="text-sm text-navy-500">Only organisers can post announcements.</p>
            )}
            {annLoading ? <p className="text-sm text-navy-500">Loading…</p> : announcements.length === 0 ? (
              <p className="text-sm text-navy-500 text-center py-6">No announcements yet</p>
            ) : (
              <div className="space-y-3">
                {announcements.map((a) => (
                  <div key={a.id} className="border border-navy-200 rounded-lg p-4">
                    <p className="font-medium text-navy-900">{a.title}</p>
                    <p className="text-sm text-navy-700 mt-1">{a.message}</p>
                    {a.createdAt && <p className="text-xs text-navy-500 mt-2">{new Date(a.createdAt).toLocaleString()}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setAnnOpen(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
