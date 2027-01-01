import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUp,
  Award,
  Bell,
  BookOpen,
  CheckCheck,
  Code2,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  PanelTop,
  Search,
  Settings,
  Shield,
  Swords,
  Trophy,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useLayoutStore } from '../store/useLayoutStore';
import { apiRequest } from '../services/api';
import type { DashboardMetrics, SubmissionSummary } from '../types/domain';
import { CommandPalette } from '../components/CommandPalette';
import { ThemeToggle } from '../components/ThemeToggle';
import { BrandMark } from '../components/ui/BrandMark';

const PRIMARY_LINKS = [
  { to: '/problems', label: 'Problems' },
  { to: '/contests', label: 'Contests' },
  { to: '/arena', label: 'Arena' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/discuss', label: 'Discuss' },
  { to: '/learn', label: 'Learn' },
];

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/problems', label: 'Problems', icon: Code2 },
  { to: '/submissions', label: 'Submissions', icon: History },
  { to: '/contests', label: 'Contests', icon: Trophy },
  { to: '/arena', label: 'Arena', icon: Swords },
  { to: '/leaderboard', label: 'Leaderboard', icon: Award },
  { to: '/discuss', label: 'Discuss', icon: MessageSquare },
  { to: '/learn', label: 'Learn', icon: BookOpen },
  { to: '/profile', label: 'Profile', icon: UserIcon },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, clearSession } = useAuthStore();
  const { sidebarCollapsed, navLayout, toggleSidebar, toggleNavLayout } = useLayoutStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [lastReadAt, setLastReadAt] = useState<string>(() => localStorage.getItem('ca-notif-read') ?? '');
  const [showScrollTop, setShowScrollTop] = useState(false);

  const isSolverRoute = /^\/problems\/.+/.test(location.pathname);
  const isAdmin = user?.role === 'ADMIN';
  const isTopBar = navLayout === 'topbar';

  const recentSubsQ = useQuery({
    queryKey: ['notif-subs', user?.id],
    queryFn: () => apiRequest<SubmissionSummary[]>('/submissions/recent'),
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  const badgesQ = useQuery({
    queryKey: ['notif-badges', user?.id],
    queryFn: () => apiRequest<DashboardMetrics>('/analytics/dashboard'),
    enabled: Boolean(user),
    staleTime: 60_000,
  });

  const notifications = [
    ...(recentSubsQ.data ?? []).slice(0, 4).map((s) => ({
      id: `sub-${s.id}`,
      title: `${s.verdict.replace(/_/g, ' ')} — #${s.problemNumber} ${s.problemTitle}`,
      subtitle: `${s.language} · ${s.passedTests}/${s.totalTests} tests · ${s.runtimeMs}ms`,
      time: s.submittedAt,
      to: `/problems/${s.problemSlug}`,
    })),
    ...(badgesQ.data?.achievements ?? [])
      .filter((a) => a.unlocked && a.unlockedAt)
      .slice(0, 3)
      .map((a) => ({
        id: `badge-${a.code}`,
        title: `Badge Unlocked: ${a.title}`,
        subtitle: a.description,
        time: a.unlockedAt!,
        to: '/profile',
      })),
  ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());

  const unreadCount = notifications.filter((n) => !lastReadAt || new Date(n.time) > new Date(lastReadAt)).length;

  const markAllRead = () => {
    const now = new Date().toISOString();
    setLastReadAt(now);
    localStorage.setItem('ca-notif-read', now);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (isSolverRoute) {
      setShowScrollTop(false);
      return;
    }
    const onScroll = () => setShowScrollTop(window.scrollY > 280);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [isSolverRoute, location.pathname]);

  const handleLogout = () => {
    clearSession();
    navigate('/');
  };

  const allNavItems = isAdmin
    ? [...NAV_ITEMS, { to: '/admin', label: 'Admin', icon: Shield }]
    : NAV_ITEMS;

  return (
    <div className="min-h-screen bg-jet text-softWhite">
      <div className="flex min-h-screen">
        {/* Optional Compact Sideways Sidebar (when user/admin toggles Side Nav) */}
        {!isTopBar && (
          <aside
            className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-edge bg-jet py-4 lg:flex ${
              sidebarCollapsed ? 'w-16 px-2' : 'w-56 px-3'
            }`}
          >
            <div className={`mb-5 flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between px-1'}`}>
              <Link to="/" className="flex items-center gap-2.5" title="CodeArena Home">
                <BrandMark size={28} />
                {!sidebarCollapsed && (
                  <div className="leading-none">
                    <div className="font-display text-sm font-bold uppercase tracking-wider text-softWhite">
                      Code<span className="text-cerulean-electric">Arena</span>
                    </div>
                    <div className="mt-1 font-mono text-[8px] font-bold uppercase tracking-[0.16em] text-mutedGrey">
                      {isAdmin ? 'Admin Console' : 'Dominate'}
                    </div>
                  </div>
                )}
              </Link>
            </div>

            <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
              {allNavItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  title={sidebarCollapsed ? label : undefined}
                  className={({ isActive }) =>
                    `relative flex items-center rounded-[4px] font-mono text-xs font-semibold uppercase tracking-wide ${
                      sidebarCollapsed ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2'
                    } ${
                      isActive
                        ? 'bg-obsidian text-softWhite'
                        : 'text-mutedGrey hover:bg-deep hover:text-softWhite'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute bottom-0 left-0 top-0 w-[3px] bg-cerulean-electric" />
                      )}
                      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
                      {!sidebarCollapsed && <span>{label}</span>}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>

            <div className="my-3 h-px bg-edge" />

            <div className="shrink-0 space-y-0.5">
              <NavLink
                to="/settings"
                title={sidebarCollapsed ? 'Settings' : undefined}
                className={({ isActive }) =>
                  `flex items-center rounded-[4px] font-mono text-xs font-semibold uppercase tracking-wide ${
                    sidebarCollapsed ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2'
                  } ${
                    isActive ? 'bg-obsidian text-softWhite' : 'text-mutedGrey hover:bg-deep hover:text-softWhite'
                  }`
                }
              >
                <Settings className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
                {!sidebarCollapsed && <span>Settings</span>}
              </NavLink>
              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  title={sidebarCollapsed ? 'Sign out' : undefined}
                  className={`flex w-full items-center rounded-[4px] font-mono text-xs font-semibold uppercase tracking-wide text-mutedGrey hover:bg-cerulean-dim hover:text-cerulean-electric ${
                    sidebarCollapsed ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2'
                  }`}
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
                  {!sidebarCollapsed && <span>Sign out</span>}
                </button>
              )}
            </div>
          </aside>
        )}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Slim Editorial Top Navigation Bar */}
          <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between gap-4 border-b border-edge bg-jet/95 px-4 backdrop-blur-sm lg:px-6">
            {/* Left */}
            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-edge-strong bg-deep text-softWhite lg:hidden"
              >
                <Menu className="h-4 w-4" strokeWidth={2} />
              </button>

              {!isTopBar ? (
                <button
                  type="button"
                  onClick={toggleSidebar}
                  aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                  className="hidden h-8 w-8 items-center justify-center rounded-[4px] border border-edge-strong bg-deep text-mutedGrey hover:border-cerulean-electric hover:text-softWhite lg:inline-flex"
                >
                  {sidebarCollapsed ? <PanelLeftOpen className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}
                </button>
              ) : (
                <Link to="/" className="flex items-center gap-2">
                  <BrandMark size={26} />
                  <span className="font-display text-sm font-bold uppercase tracking-wider text-softWhite">
                    Code<span className="text-cerulean-electric">Arena</span>
                  </span>
                </Link>
              )}

              <Link to="/" className="flex items-center gap-2 lg:hidden">
                <BrandMark size={24} />
                <span className="font-display text-sm font-bold uppercase tracking-wider text-softWhite">
                  Code<span className="text-cerulean-electric">Arena</span>
                </span>
              </Link>
            </div>

            {/* Center Editorial Links with Animated Crimson Underline */}
            <nav className="no-scrollbar hidden items-center gap-6 overflow-x-auto lg:flex">
              <NavLink to="/dashboard" className="nav-link-editorial">Dashboard</NavLink>
              {PRIMARY_LINKS.map((item) => (
                <NavLink key={item.to} to={item.to} className="nav-link-editorial">
                  {item.label}
                </NavLink>
              ))}
              {isAdmin && (
                <NavLink to="/admin" className="nav-link-editorial">Admin</NavLink>
              )}
            </nav>

            {/* Right Controls */}
            <div className="relative flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={toggleNavLayout}
                title={isTopBar ? 'Switch to Side Nav' : 'Switch to Top Nav'}
                className="hidden h-8 w-8 items-center justify-center rounded-[4px] border border-edge-strong bg-deep text-mutedGrey hover:border-cerulean-electric hover:text-softWhite lg:inline-flex"
              >
                {isTopBar ? <PanelLeft className="h-3.5 w-3.5" /> : <PanelTop className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search (Ctrl+K)"
                title="Search (Ctrl+K)"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-edge-strong bg-deep text-mutedGrey hover:border-cerulean-electric hover:text-softWhite"
              >
                <Search className="h-3.5 w-3.5" strokeWidth={2} />
              </button>

              <ThemeToggle />

              {user && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((v) => !v)}
                    aria-label="Notifications"
                    className="relative inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-edge-strong bg-deep text-mutedGrey hover:border-cerulean-electric hover:text-softWhite"
                  >
                    <Bell className="h-3.5 w-3.5" strokeWidth={2} />
                    {unreadCount > 0 && (
                      <span className="absolute right-1 top-1 h-1.5 w-1.5 bg-cerulean-electric" />
                    )}
                  </button>
                  {notifOpen && (
                    <div className="surface-card absolute right-0 top-10 z-40 w-80 overflow-hidden">
                      <div className="flex items-center justify-between border-b border-edge bg-obsidian px-4 py-2.5">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-softWhite">
                          Activity ({unreadCount})
                        </span>
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-cerulean-electric hover:underline"
                        >
                          <CheckCheck className="h-3 w-3" /> Clear
                        </button>
                      </div>
                      <div className="max-h-72 divide-y divide-edge overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="p-4 text-xs text-mutedGrey">No recent activity yet.</div>
                        ) : (
                          notifications.map((n) => (
                            <Link
                              key={n.id}
                              to={n.to}
                              onClick={() => setNotifOpen(false)}
                              className="block px-4 py-3 text-xs hover:bg-obsidian"
                            >
                              <div className="font-semibold text-softWhite">{n.title}</div>
                              <div className="mt-0.5 text-mutedGrey">{n.subtitle}</div>
                              <div className="mt-1 font-mono text-[10px] text-mutedGrey">{new Date(n.time).toLocaleString()}</div>
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {user ? (
                <Link
                  to="/profile"
                  className="hidden h-8 items-center gap-2 rounded-[4px] border border-edge-strong bg-deep px-2.5 hover:border-cerulean-electric sm:inline-flex"
                >
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.fullName} className="h-5 w-5 object-cover" />
                  ) : (
                    <span className="font-mono text-[10px] font-bold text-cerulean-electric">
                      {user.fullName.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <span className="font-mono text-[11px] font-bold text-softWhite">{user.username}</span>
                </Link>
              ) : (
                <Link to="/problems" className="btn-primary hidden py-1.5 sm:inline-flex">
                  Start Coding
                </Link>
              )}
            </div>
          </header>

          {/* Main Content */}
          <main
            className={`min-h-0 min-w-0 w-full flex-1 ${
              isSolverRoute
                ? 'overflow-y-auto px-3 py-3 lg:h-[calc(100vh-52px)] lg:overflow-hidden'
                : 'mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8'
            }`}
          >
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 flex h-full w-72 flex-col border-r border-edge bg-jet p-5">
            <div className="mb-6 flex items-center justify-between border-b border-edge pb-4">
              <Link to="/" className="flex items-center gap-2.5">
                <BrandMark size={28} />
                <span className="font-display text-sm font-bold uppercase tracking-wider text-softWhite">
                  Code<span className="text-cerulean-electric">Arena</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-[4px] border border-edge-strong p-1.5 text-mutedGrey"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto">
              {allNavItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-[4px] border px-3 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider ${
                      isActive
                        ? 'border-cerulean-electric bg-obsidian text-softWhite'
                        : 'border-transparent text-mutedGrey hover:bg-deep hover:text-softWhite'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
              <NavLink
                to="/settings"
                className="flex items-center gap-3 rounded-[4px] px-3 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-mutedGrey hover:bg-deep hover:text-softWhite"
              >
                <Settings className="h-4 w-4" />
                Settings
              </NavLink>
            </nav>
            <div className="border-t border-edge pt-4">
              {user ? (
                <button type="button" onClick={handleLogout} className="btn-secondary w-full">
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              ) : (
                <Link to="/auth/login" className="btn-primary w-full">Sign In</Link>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Floating Scroll-to-Top */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          className="fixed bottom-6 right-6 z-40 inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-edge-strong bg-deep text-softWhite hover:border-cerulean-electric hover:text-cerulean-electric"
        >
          <ArrowUp className="h-4 w-4" strokeWidth={2} />
        </button>
      )}

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
