import { Outlet, Link, useLocation, useParams, useNavigate } from 'react-router-dom';
import {
  ChevronLeft, Home, MapPin, DollarSign, Users, Bot, Images,
  BarChart2, Settings, Pencil, Copy, XCircle, Archive, LogOut,
  Share2, Megaphone, Menu, X, ChevronRight,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { cn } from '@/utils/cn';
import { tripApi, type TripAnnouncement } from '@/services/tripApi';
import type { Trip } from '@/types';
import { useAuth } from '@/features/auth/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, Button, Input, Textarea } from '@/components/ui';
import { api } from '@/services/api';

const NAV = [
  { name: 'Overview',     href: (id: string) => `/trips/${id}`,              icon: Home      },
  { name: 'Itinerary',    href: (id: string) => `/trips/${id}/itinerary`,    icon: MapPin    },
  { name: 'Expenses',     href: (id: string) => `/trips/${id}/expenses`,     icon: DollarSign},
  { name: 'Settlements',  href: (id: string) => `/trips/${id}/settlements`,  icon: Users     },
  { name: 'AI Copilot',   href: (id: string) => `/trips/${id}/ai-copilot`,   icon: Bot       },
  { name: 'Memories',     href: (id: string) => `/trips/${id}/memories`,     icon: Images    },
  { name: 'Analytics',    href: (id: string) => `/trips/${id}/analytics`,    icon: BarChart2 },
  { name: 'Participants', href: (id: string) => `/trips/${id}/participants`,  icon: Settings  },
];

export function TripLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { tripId } = useParams<{ tripId: string }>();
  const { user } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [trip,        setTrip]        = useState<Trip | null>(null);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [busy,        setBusy]        = useState(false);

  const [editOpen,  setEditOpen]  = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [annOpen,   setAnnOpen]   = useState(false);

  const [shareEnabled, setShareEnabled] = useState(false);
  const [shareToken,   setShareToken]   = useState<string | null>(null);
  const [announcements, setAnnouncements] = useState<TripAnnouncement[]>([]);
  const [annLoading,    setAnnLoading]    = useState(false);
  const [annTitle,  setAnnTitle]  = useState('');
  const [annMsg,    setAnnMsg]    = useState('');

  const [editForm, setEditForm] = useState({
    title: '', destination: '', description: '',
    startDate: '', endDate: '', budget: '', currency: 'INR',
  });

  useEffect(() => { if (tripId) loadTrip(); }, [tripId]); // eslint-disable-line

  async function loadTrip() {
    try {
      const data = await tripApi.getTrip(tripId!);
      setTrip(data);
      const ext = data as Trip & { shareEnabled?: boolean; shareToken?: string };
      if (typeof ext.shareEnabled === 'boolean') setShareEnabled(ext.shareEnabled);
      if (ext.shareToken) setShareToken(ext.shareToken);
      setEditForm({
        title: data.title || '', destination: data.destination || '',
        description: data.description || '',
        startDate: data.startDate || '', endDate: data.endDate || '',
        budget: data.estimatedBudgetMinor ? String(data.estimatedBudgetMinor / 100) : '',
        currency: data.currency || 'INR',
      });
      const isCreator = !!user?.id && data.creatorId === user.id;
      if (isCreator) { setIsOrganizer(true); return; }
      if (user?.id) {
        const parts = await tripApi.getParticipants(tripId!, { size: 100 });
        const me = (parts.content || []).find(p => p.userId === user.id);
        if (me?.role === 'CREATOR' || me?.role === 'ORGANIZER') setIsOrganizer(true);
      }
    } catch { toast.error('Failed to load trip'); }
  }

  async function handleEditSave() {
    setBusy(true);
    try {
      const updated = await tripApi.updateTrip(tripId!, {
        title: editForm.title, destination: editForm.destination,
        description: editForm.description || undefined,
        startDate: editForm.startDate || undefined, endDate: editForm.endDate || undefined,
        currency: editForm.currency as Trip['currency'],
        estimatedBudgetMinor: editForm.budget ? Math.round(parseFloat(editForm.budget) * 100) : undefined,
      });
      setTrip(updated);
      toast.success('Trip updated');
      setEditOpen(false);
    } catch { toast.error('Failed to update trip'); }
    finally { setBusy(false); }
  }

  async function handleDuplicate() {
    if (!confirm('Duplicate this trip?')) return;
    setBusy(true);
    try {
      const created = await tripApi.duplicateTrip(tripId!);
      toast.success('Trip duplicated');
      navigate(created?.id ? `/trips/${created.id}` : '/trips');
    } catch { toast.error('Failed to duplicate'); }
    finally { setBusy(false); }
  }

  async function handleCancel() {
    if (!confirm('Cancel this trip?')) return;
    setBusy(true);
    try {
      const updated = await tripApi.cancelTrip(tripId!);
      if (updated) setTrip(updated);
      toast.success('Trip cancelled');
    } catch { toast.error('Failed to cancel'); }
    finally { setBusy(false); }
  }

  async function handleArchive() {
    if (!confirm('Archive this trip? This cannot be undone.')) return;
    setBusy(true);
    try {
      await tripApi.deleteTrip(tripId!);
      toast.success('Trip archived');
      navigate('/trips');
    } catch { toast.error('Failed to archive'); }
    finally { setBusy(false); }
  }

  async function handleLeave() {
    if (!confirm('Leave this trip?')) return;
    setBusy(true);
    try {
      await api.delete(`/v1/trips/${tripId}/participants/me`);
      toast.success('You left the trip');
      navigate('/trips');
    } catch { toast.error('Failed to leave trip'); }
    finally { setBusy(false); }
  }

  async function handleShareToggle(enabled: boolean) {
    setBusy(true);
    try {
      const res = await tripApi.setShareEnabled(tripId!, enabled);
      setShareEnabled(res.shareEnabled ?? res.enabled ?? enabled);
      if (res.shareToken) setShareToken(res.shareToken);
      toast.success(enabled ? 'Public sharing enabled' : 'Sharing disabled');
    } catch { toast.error('Failed to update sharing'); }
    finally { setBusy(false); }
  }

  async function loadAnnouncements() {
    setAnnLoading(true);
    try { setAnnouncements(await tripApi.getAnnouncements(tripId!)); }
    catch { toast.error('Failed to load announcements'); }
    finally { setAnnLoading(false); }
  }

  async function handlePostAnnouncement() {
    if (!annTitle.trim() || !annMsg.trim()) { toast.error('Title and message required'); return; }
    setBusy(true);
    try {
      const created = await tripApi.createAnnouncement(tripId!, { title: annTitle.trim(), message: annMsg.trim() });
      setAnnouncements(prev => [created, ...prev]);
      setAnnTitle(''); setAnnMsg('');
      toast.success('Announcement posted');
    } catch { toast.error('Failed to post announcement'); }
    finally { setBusy(false); }
  }

  async function copy(text: string, label: string) {
    try { await navigator.clipboard.writeText(text); toast.success(`${label} copied`); }
    catch { toast.error('Could not copy'); }
  }

  const tripLink   = `${window.location.origin}/trips/${tripId}`;
  const inviteLink = `${window.location.origin}/trips/${tripId}/participants`;

  const isActive = (href: string) => location.pathname === href || location.pathname.startsWith(href + '/');

  const actionRow = 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-navy-600 hover:bg-navy-50 hover:text-navy-900 transition-colors disabled:opacity-40';

  return (
    <div className="min-h-screen bg-navy-50 flex">
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-navy-900/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)} aria-hidden />
      )}

      {/* ── Trip sidebar ──────────────────────────────────────────── */}
      <aside className={cn(
        'fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-navy-200 flex flex-col',
        'transition-transform duration-300 ease-out lg:translate-x-0',
        sidebarOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full',
      )}>
        {/* Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-navy-100 flex-shrink-0">
          <div className="min-w-0 flex-1">
            <p className="text-2xs font-semibold text-navy-400 uppercase tracking-widest mb-0.5">Trip workspace</p>
            <p className="text-sm font-bold text-navy-900 truncate">{trip?.title ?? '…'}</p>
          </div>
          <button onClick={() => setSidebarOpen(false)}
            className="lg:hidden ml-2 p-1.5 rounded-lg text-navy-400 hover:bg-navy-100 transition-colors"
            aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Back link */}
        <div className="px-4 pt-3 pb-2 flex-shrink-0">
          <Link to="/trips"
            className="flex items-center gap-2 text-xs font-medium text-navy-500 hover:text-navy-800 transition-colors group">
            <ChevronLeft className="h-3.5 w-3.5 group-hover:-translate-x-0.5 transition-transform" />
            All Trips
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-1" aria-label="Trip sections">
          <ul className="space-y-0.5" role="list">
            {NAV.map(item => {
              const href   = item.href(tripId!);
              const active = isActive(href);
              const Icon   = item.icon;
              return (
                <li key={item.name}>
                  <Link to={href} onClick={() => setSidebarOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all group',
                      active
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-navy-600 hover:bg-navy-50 hover:text-navy-900',
                    )}>
                    <div className={cn('flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
                      active ? 'bg-primary-100' : 'group-hover:bg-navy-100')}>
                      <Icon className="h-4 w-4" aria-hidden />
                    </div>
                    <span className="flex-1">{item.name}</span>
                    {active && <ChevronRight className="h-3.5 w-3.5 text-primary-400" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Trip actions */}
        {isOrganizer && (
          <div className="border-t border-navy-100 p-3 space-y-0.5 flex-shrink-0">
            <p className="px-3 mb-1.5 text-2xs font-semibold text-navy-400 uppercase tracking-widest">Trip Actions</p>
            <button className={actionRow} onClick={() => setEditOpen(true)}         disabled={busy}><Pencil   className="h-4 w-4" /> Edit Trip</button>
            <button className={actionRow} onClick={() => setShareOpen(true)}        disabled={busy}><Share2   className="h-4 w-4" /> Share</button>
            <button className={actionRow} onClick={() => { setAnnOpen(true); loadAnnouncements(); }}><Megaphone className="h-4 w-4" /> Announcements</button>
            <button className={actionRow} onClick={handleDuplicate}                 disabled={busy}><Copy     className="h-4 w-4" /> Duplicate</button>
            <button className={actionRow} onClick={handleCancel}                    disabled={busy}><XCircle  className="h-4 w-4" /> Cancel Trip</button>
            <button className={actionRow} onClick={handleArchive}                   disabled={busy}><Archive  className="h-4 w-4" /> Archive</button>
          </div>
        )}
        <div className={cn('border-t border-navy-100 p-3', !isOrganizer && 'mt-auto')}>
          <button
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors disabled:opacity-40"
            onClick={handleLeave} disabled={busy}>
            <LogOut className="h-4 w-4" /> Leave Trip
          </button>
        </div>
      </aside>

      {/* ── Main content ──────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 flex items-center gap-4 border-b border-navy-200 bg-white/90 backdrop-blur-sm px-4 lg:px-6 shadow-xs flex-shrink-0">
          <button onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl text-navy-500 hover:bg-navy-100 transition-colors"
            aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>

          {/* Back + trip title on desktop */}
          <div className="hidden lg:flex items-center gap-2 text-sm min-w-0">
            <Link to="/trips" className="flex items-center gap-1 text-navy-400 hover:text-navy-700 transition-colors flex-shrink-0">
              <ChevronLeft className="h-4 w-4" /> All Trips
            </Link>
            <span className="text-navy-300">/</span>
            <span className="font-semibold text-navy-900 truncate">{trip?.title}</span>
          </div>

          <div className="flex-1" />

          <div className="flex items-center gap-2">
            <button onClick={() => { setAnnOpen(true); loadAnnouncements(); }}
              className="hidden sm:flex btn-ghost btn-sm items-center gap-1.5 text-navy-600">
              <Megaphone className="h-4 w-4" /> Announcements
            </button>
            <button onClick={() => setShareOpen(true)}
              className="btn-outline btn-sm flex items-center gap-1.5">
              <Share2 className="h-4 w-4" /> Share
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 animate-fade-in" role="main">
          <Outlet />
        </main>
      </div>

      {/* ── Edit dialog ───────────────────────────────────────────── */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Edit Trip</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Title</label>
                <Input value={editForm.title} onChange={e => setEditForm(p => ({...p, title: e.target.value}))} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Destination</label>
                <Input value={editForm.destination} onChange={e => setEditForm(p => ({...p, destination: e.target.value}))} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Description</label>
                <Textarea value={editForm.description} onChange={e => setEditForm(p => ({...p, description: e.target.value}))} rows={3} />
              </div>
              <div>
                <label className="label">Start date</label>
                <Input type="date" value={editForm.startDate} onChange={e => setEditForm(p => ({...p, startDate: e.target.value}))} />
              </div>
              <div>
                <label className="label">End date</label>
                <Input type="date" value={editForm.endDate} onChange={e => setEditForm(p => ({...p, endDate: e.target.value}))} />
              </div>
              <div>
                <label className="label">Budget</label>
                <Input type="number" min="0" step="0.01" value={editForm.budget} onChange={e => setEditForm(p => ({...p, budget: e.target.value}))} placeholder="0.00" />
              </div>
              <div>
                <label className="label">Currency</label>
                <select className="input" value={editForm.currency} onChange={e => setEditForm(p => ({...p, currency: e.target.value}))}>
                  {['INR','USD','EUR','GBP'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleEditSave} disabled={busy}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Share dialog ──────────────────────────────────────────── */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Share Trip</DialogTitle></DialogHeader>
          <div className="space-y-5 py-2">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="font-medium text-navy-900 text-sm">Public link</p>
                <p className="text-xs text-navy-500">Anyone with the link can view this trip</p>
              </div>
              <input type="checkbox" checked={shareEnabled} disabled={busy}
                onChange={e => handleShareToggle(e.target.checked)}
                className="h-4 w-4 rounded text-primary-600 focus:ring-primary-500" />
            </label>
            {shareToken && <p className="text-xs text-navy-400 font-mono bg-navy-50 rounded-lg px-3 py-2 break-all">Token: {shareToken}</p>}
            <div>
              <p className="label">Trip link</p>
              <div className="flex gap-2">
                <Input readOnly value={tripLink} className="flex-1 text-xs" />
                <Button variant="outline" size="sm" onClick={() => copy(tripLink, 'Trip link')}>Copy</Button>
              </div>
            </div>
            <div>
              <p className="label">Invite link</p>
              <div className="flex gap-2">
                <Input readOnly value={inviteLink} className="flex-1 text-xs" />
                <Button variant="outline" size="sm" onClick={() => copy(inviteLink, 'Invite link')}>Copy</Button>
              </div>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setShareOpen(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Announcements dialog ──────────────────────────────────── */}
      <Dialog open={annOpen} onOpenChange={setAnnOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Announcements</DialogTitle></DialogHeader>
          {isOrganizer && (
            <div className="space-y-3 p-4 bg-navy-50 rounded-xl border border-navy-200">
              <Input placeholder="Announcement title" value={annTitle} onChange={e => setAnnTitle(e.target.value)} />
              <Textarea placeholder="Message for the group…" value={annMsg} onChange={e => setAnnMsg(e.target.value)} rows={3} />
              <div className="flex justify-end">
                <Button onClick={handlePostAnnouncement} disabled={busy || !annTitle.trim() || !annMsg.trim()}>Post</Button>
              </div>
            </div>
          )}
          <div className="space-y-3 mt-2">
            {annLoading ? (
              <p className="text-sm text-navy-500 text-center py-4">Loading…</p>
            ) : announcements.length === 0 ? (
              <p className="text-sm text-navy-500 text-center py-8">No announcements yet.</p>
            ) : announcements.map(a => (
              <div key={a.id} className="border border-navy-200 rounded-xl p-4">
                <p className="font-semibold text-navy-900 text-sm">{a.title}</p>
                <p className="text-sm text-navy-600 mt-1 leading-relaxed">{a.message}</p>
                {a.createdAt && <p className="text-xs text-navy-400 mt-2">{new Date(a.createdAt).toLocaleString()}</p>}
              </div>
            ))}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setAnnOpen(false)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
