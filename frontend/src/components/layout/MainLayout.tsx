import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu, X, LogOut, Settings, Home, Briefcase,
  BarChart2, Bell, Plus, ChevronRight, MapPin,
} from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { cn } from '@/utils/cn';
import { notificationApi } from '@/services/notificationApi';

const NAV = [
  { name: 'Dashboard',     href: '/dashboard',    icon: Home      },
  { name: 'My Trips',      href: '/trips',         icon: Briefcase },
  { name: 'Analytics',     href: '/analytics',     icon: BarChart2 },
  { name: 'Notifications', href: '/notifications', icon: Bell      },
  { name: 'Settings',      href: '/settings',      icon: Settings  },
];

function isActive(pathname: string, href: string) {
  return href === '/dashboard'
    ? pathname === '/dashboard'
    : pathname === href || pathname.startsWith(href + '/');
}

function Avatar({ name, url, size = 'md' }: { name?: string; url?: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? 'U';
  const sz = size === 'sm' ? 'h-7 w-7 text-xs' : size === 'lg' ? 'h-11 w-11 text-base' : 'h-9 w-9 text-sm';
  return (
    <div className={cn('rounded-full bg-gradient-to-br from-primary-500 to-teal-600 flex items-center justify-center text-white font-semibold flex-shrink-0 overflow-hidden', sz)}>
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : initials}
    </div>
  );
}

export function MainLayout() {
  const location  = useLocation();
  const navigate  = useNavigate();
  const { user, logout } = useAuth();
  const [sidebarOpen,  setSidebarOpen]  = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [unreadCount,  setUnreadCount]  = useState(0);

  const loadUnread = useCallback(async () => {
    try { setUnreadCount(await notificationApi.getUnreadCount()); } catch { /* keep last */ }
  }, []);

  useEffect(() => {
    loadUnread();
    const id = setInterval(loadUnread, 30_000);
    return () => clearInterval(id);
  }, [loadUnread, location.pathname]);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    setSidebarOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-navy-50 flex">
      {/* Backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-navy-900/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)} aria-hidden />
      )}

      {/* ── Sidebar ───────────────────────────────────────────────── */}
      <aside
        id="main-sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-navy-200',
          'flex flex-col transition-transform duration-300 ease-out lg:translate-x-0',
          sidebarOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full',
        )}
      >
        {/* Logo row */}
        <div className="flex h-16 items-center justify-between px-5 border-b border-navy-100 flex-shrink-0">
          <Link to="/dashboard" onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-2.5 group">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-primary-600 to-teal-600 shadow-sm group-hover:shadow transition-shadow">
              <MapPin className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-navy-900 text-lg">TripSync</span>
          </Link>
          <button onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-navy-400 hover:bg-navy-100 hover:text-navy-700 transition-colors"
            aria-label="Close sidebar">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* New trip CTA */}
        <div className="px-4 py-4 flex-shrink-0">
          <Link to="/trips/new" onClick={() => setSidebarOpen(false)}
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 px-4 py-2.5 text-sm font-semibold text-white transition-all shadow-sm hover:shadow-md active:scale-[0.98]">
            <Plus className="h-4 w-4" />
            New Trip
          </Link>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Main">
          <p className="px-3 mb-2 text-2xs font-semibold text-navy-400 uppercase tracking-widest">Menu</p>
          <ul className="space-y-0.5" role="list">
            {NAV.map(item => {
              const active = isActive(location.pathname, item.href);
              const Icon   = item.icon;
              return (
                <li key={item.name}>
                  <Link to={item.href} onClick={() => setSidebarOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all group',
                      active
                        ? 'bg-primary-50 text-primary-700 shadow-sm'
                        : 'text-navy-600 hover:bg-navy-50 hover:text-navy-900',
                    )}>
                    <div className={cn('flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
                      active ? 'bg-primary-100' : 'group-hover:bg-navy-100')}>
                      <Icon className="h-4 w-4" aria-hidden />
                    </div>
                    <span className="flex-1">{item.name}</span>
                    {item.href === '/notifications' && unreadCount > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center tabular">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                    {active && <ChevronRight className="h-3.5 w-3.5 text-primary-400" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* User section */}
        <div className="border-t border-navy-100 p-4 flex-shrink-0">
          <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-navy-50 transition-colors cursor-pointer"
            onClick={() => navigate('/settings')}>
            <Avatar name={user?.fullName} url={user?.avatarUrl} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-navy-900 truncate">{user?.fullName}</p>
              <p className="text-xs text-navy-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button onClick={handleLogout}
            className="mt-2 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors">
            <LogOut className="h-4 w-4 flex-shrink-0" />
            Sign out
          </button>
        </div>
      </aside>

      {/* ── Main area ─────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 flex items-center gap-4 border-b border-navy-200 bg-white/90 backdrop-blur-sm px-4 lg:px-6 shadow-xs flex-shrink-0">
          <button onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl text-navy-500 hover:bg-navy-100 transition-colors"
            aria-label="Open menu" aria-expanded={sidebarOpen} aria-controls="main-sidebar">
            <Menu className="h-5 w-5" />
          </button>

          {/* Breadcrumb-style title */}
          <div className="hidden sm:flex items-center gap-2 text-sm text-navy-500" aria-label="Breadcrumb">
            <Link to="/dashboard" className="hover:text-navy-700 transition-colors">Home</Link>
            {location.pathname !== '/dashboard' && (
              <>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-medium text-navy-900">
                  {NAV.find(item => item.href === location.pathname)?.name ??
                    (location.pathname.startsWith('/trips/') ? 'Trip details' : 'Your account')}
                </span>
              </>
            )}
          </div>

          <div className="flex-1" />

          {/* Bell */}
          <Link to="/notifications" aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : 'Notifications'}
            className="relative p-2 rounded-xl text-navy-500 hover:bg-navy-100 hover:text-navy-700 transition-colors">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>

          {/* User pill */}
          <div className="relative">
            <button onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-2.5 rounded-xl pl-1.5 pr-3 py-1.5 hover:bg-navy-100 transition-colors"
              aria-expanded={userMenuOpen}>
              <Avatar name={user?.fullName} url={user?.avatarUrl} size="sm" />
              <span className="hidden md:block text-sm font-medium text-navy-800 max-w-[120px] truncate">
                {user?.fullName?.split(' ')[0]}
              </span>
            </button>

            {userMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} aria-hidden />
                <div className="absolute right-0 top-full mt-2 z-50 w-52 rounded-2xl border border-navy-200 bg-white py-1.5 shadow-lg animate-scale-in">
                  <div className="px-4 py-3 border-b border-navy-100">
                    <p className="text-sm font-semibold text-navy-900 truncate">{user?.fullName}</p>
                    <p className="text-xs text-navy-400 truncate">{user?.email}</p>
                  </div>
                  <Link to="/settings" onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-navy-700 hover:bg-navy-50 transition-colors">
                    <Settings className="h-4 w-4 text-navy-400" />
                    Settings
                  </Link>
                  <div className="border-t border-navy-100 mt-1 pt-1">
                    <button onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors">
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 animate-fade-in" role="main" id="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
