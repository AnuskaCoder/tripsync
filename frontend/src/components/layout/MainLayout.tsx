import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu, X, LogOut, User, Settings, Home, Briefcase,
  BarChart2, Bell, Plus,
} from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { cn } from '@/utils/cn';
import { notificationApi } from '@/services/notificationApi';

const navigation = [
  { name: 'Dashboard',      href: '/dashboard',      icon: Home      },
  { name: 'My Trips',       href: '/trips',           icon: Briefcase },
  { name: 'Analytics',      href: '/analytics',       icon: BarChart2 },
  { name: 'Notifications',  href: '/notifications',   icon: Bell      },
  { name: 'Settings',       href: '/settings',        icon: Settings  },
];

function isActive(pathname: string, href: string) {
  if (href === '/dashboard') return pathname === '/dashboard';
  return pathname === href || pathname.startsWith(href + '/');
}

export function MainLayout() {
  const location  = useLocation();
  const navigate  = useNavigate();
  const { user, logout } = useAuth();
  const [sidebarOpen,  setSidebarOpen]  = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [unreadCount,  setUnreadCount]  = useState(0);

  const loadUnread = useCallback(async () => {
    try {
      const count = await notificationApi.getUnreadCount();
      setUnreadCount(count);
    } catch { /* keep last count */ }
  }, []);

  useEffect(() => {
    loadUnread();
    const interval = setInterval(loadUnread, 30_000);
    return () => clearInterval(interval);
  }, [loadUnread, location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const avatarInitials = user?.fullName
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) ?? 'U';

  // ── Sidebar inner content ──────────────────────────────────────────────────
  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Logo row */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-navy-200">
        <Link
          to="/dashboard"
          className="flex items-center gap-2"
          aria-label="TripSync Home"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
            <Briefcase className="h-5 w-5 text-white" aria-hidden="true" />
          </div>
          <span className="font-semibold text-navy-900">TripSync</span>
        </Link>
        <button
          className="lg:hidden p-2 rounded-lg text-navy-500 hover:bg-navy-100"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* New Trip CTA */}
      <div className="px-3 pt-4 pb-2">
        <Link
          to="/trips/new"
          className="flex items-center justify-center gap-2 w-full rounded-lg bg-primary-600 hover:bg-primary-700 px-4 py-2.5 text-sm font-medium text-white transition-colors"
          onClick={() => setSidebarOpen(false)}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Trip
        </Link>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto px-3 py-2" aria-label="Main navigation">
        <ul className="space-y-1" role="list">
          {navigation.map((item) => {
            const active = isActive(location.pathname, item.href);
            const Icon   = item.icon;
            return (
              <li key={item.name}>
                <Link
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-navy-600 hover:bg-navy-100 hover:text-navy-900',
                  )}
                >
                  <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                  {item.name}
                  {item.href === '/notifications' && unreadCount > 0 && (
                    <span
                      className="ml-auto min-w-[20px] px-1.5 py-0.5 rounded-full bg-red-500 text-white text-xs font-semibold text-center"
                      aria-label={`${unreadCount} unread`}
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User section */}
      <div className="border-t border-navy-200 p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 overflow-hidden flex-shrink-0">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
            ) : (
              <span className="font-medium text-primary-600 text-sm">{avatarInitials}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-navy-900 truncate">{user?.fullName}</p>
            <p className="text-xs text-navy-500 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors"
        >
          <LogOut className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-navy-50">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        id="main-sidebar"
        className={cn(
          'fixed top-0 left-0 z-50 h-full w-64 bg-white border-r border-navy-200 transform transition-transform duration-300 lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Main navigation"
      >
        <SidebarContent />
      </aside>

      {/* Main area */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-navy-200 bg-white px-4 shadow-sm lg:px-6">
          {/* Mobile hamburger */}
          <button
            className="lg:hidden p-2 rounded-lg text-navy-500 hover:bg-navy-100"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
            aria-expanded={sidebarOpen}
            aria-controls="main-sidebar"
          >
            <Menu className="h-6 w-6" aria-hidden="true" />
          </button>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Right side actions */}
          <div className="flex items-center gap-2">
            {/* Bell */}
            <Link
              to="/notifications"
              className="relative p-2 rounded-lg text-navy-600 hover:bg-navy-100"
              aria-label={
                unreadCount > 0
                  ? `Notifications, ${unreadCount} unread`
                  : 'Notifications'
              }
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-semibold text-center leading-[18px]">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>

            {/* User menu */}
            <div className="relative">
              <button
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-navy-600 hover:bg-navy-100"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                aria-expanded={userMenuOpen}
                aria-haspopup="true"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 overflow-hidden">
                  {user?.avatarUrl ? (
                    <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <span className="text-xs font-medium text-primary-600">{avatarInitials}</span>
                  )}
                </div>
                <span className="hidden font-medium text-navy-900 lg:block">{user?.fullName}</span>
              </button>

              {userMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setUserMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-navy-200 bg-white py-1 shadow-lg">
                    <Link
                      to="/settings"
                      className="flex items-center gap-2 px-4 py-2 text-sm text-navy-700 hover:bg-navy-50"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      <User className="h-4 w-4" aria-hidden="true" />
                      Profile & Settings
                    </Link>
                    <button
                      onClick={() => { setUserMenuOpen(false); handleLogout(); }}
                      className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-6" id="main-content" role="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
