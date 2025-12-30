'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Bell, HelpCircle, Menu, Settings, SunMedium, MoonStar, ChevronRight, LayoutDashboard, CreditCard, History, Users, LogOut, BookOpen, Rocket, Sparkles, Code, Gift, Info, ExternalLink, PlayCircle, CheckCircle2 } from 'lucide-react';
import { CSSProperties, ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { cn } from '@/lib/utils';
import { useAuth } from '@/components/auth-provider';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { signOutUser } from '@/lib/firebase-auth';
import { getNotificationsForOwner, markNotificationRead, getUnreadNotificationsCount } from '@/lib/firestore';
import { formatDistanceToNow } from 'date-fns';

type NavItem = {
  label: string;
  href: string;
  description?: string;
  meta?: string;
  icon?: React.ComponentType<{ className?: string }>;
};

type PanelType = 'help' | 'notifications' | 'settings';

const PANEL_OPTIONS: readonly PanelType[] = ['help', 'notifications', 'settings'];
const THEME_STORAGE_KEY = 'betafy-console-theme';

const isPanelOption = (value: string | null): value is PanelType =>
  Boolean(value && PANEL_OPTIONS.includes(value as PanelType));

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Get Started',
    items: [
      {
        label: 'Dashboard',
        href: '/dashboard',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: 'Lifecycle',
    items: [
      {
        label: 'Gigs',
        href: '/dashboard/gig-history',
        icon: History,
      },
      {
        label: 'Payments',
        href: '/dashboard/payment-history',
        icon: CreditCard,
      },
      {
        label: 'Testers',
        href: '/dashboard/testers',
        icon: Users,
      },
    ],
  },
  {
    title: 'Documentation',
    items: [
      {
        label: 'Introduction',
        href: '/introduction',
        icon: Info,
      },
      {
        label: 'How It Works',
        href: '/how-it-works',
        icon: PlayCircle,
      },
      {
        label: 'SDK Integration',
        href: '/sdk-integration',
        icon: Code,
      },
      {
        label: 'What You Get',
        href: '/what-you-get',
        icon: Gift,
      },
    ],
  },
];

type ConsoleShellProps = {
  children: ReactNode;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  activePath?: string;
};

function ConsoleShellContent({ children, title, subtitle, actions, activePath }: ConsoleShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const basePath = pathname ?? '/';
  const currentPath = activePath ?? pathname;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<PanelType | null>(null);
  const { user } = useAuth();
  const userEmail = user?.email ?? 'owner@example.com';
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(true);
  const userInitials =
    (user?.displayName
      ? user.displayName
          .split(' ')
          .filter(Boolean)
          .map(name => name[0]?.toUpperCase())
          .join('')
      : userEmail.slice(0, 2).toUpperCase()) || 'BO';

  const backgroundPatternStyles: CSSProperties = {
    backgroundImage:
      'radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.35) 1px, transparent 0)',
    backgroundSize: '34px 34px',
  };

  const flattenedNav = useMemo(
    () =>
      NAV_GROUPS.flatMap(group =>
        group.items.map(item => ({
          ...item,
          baseHref: item.href.split('?')[0],
        }))
      ),
    []
  );

  const actionBarRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const ownerWorkspace = useMemo(
    () => ({
      workspaceName: user?.displayName || 'Suhail Cv',
      contactEmail: userEmail,
      company: 'Betafy Labs',
      tagline: 'Invite real users to shape your roadmap.',
    }),
    [user?.displayName, userEmail]
  );
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light');

  const updatePanelQuery = useCallback(
    (panel: PanelType | null) => {
      const params = new URLSearchParams(searchParams?.toString() ?? '');
      if (panel) {
        params.set('panel', panel);
      } else {
        params.delete('panel');
      }
      const query = params.toString();
      const targetPath = query ? `${basePath}?${query}` : basePath;
      router.replace(targetPath, { scroll: false });
    },
    [router, searchParams, basePath]
  );

  const closePanel = useCallback(() => {
    setActivePanel(null);
    updatePanelQuery(null);
  }, [updatePanelQuery]);

  const togglePanel = (panel: PanelType) => {
    if (activePanel === panel) {
      closePanel();
      return;
    }
    setActivePanel(panel);
    updatePanelQuery(panel);
  };
  useEffect(() => {
    const panelParam = searchParams?.get('panel');
    if (isPanelOption(panelParam)) {
      setActivePanel(prev => (prev === panelParam ? prev : panelParam));
    } else {
      setActivePanel(prev => (prev ? null : prev));
    }
  }, [searchParams]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY) as 'light' | 'dark' | null;
    if (storedTheme) {
      setThemeMode(storedTheme);
      return;
    }
    // Default to light mode when no preference is stored
    setThemeMode('light');
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
  }, [themeMode]);

  const handleThemeSelection = (mode: 'light' | 'dark') => {
    setThemeMode(mode);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    }
  };

  const handleLogout = async () => {
    try {
      await signOutUser();
      router.push('/login');
    } catch (error) {
      console.error('Error signing out:', error);
      // Still redirect to login even if signout fails
      router.push('/login');
    }
  };

  useEffect(() => {
    if (!activePanel) {
      return;
    }

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePanel();
      }
    };
    const handleClick = (event: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(event.target as Node) &&
        actionBarRef.current &&
        !actionBarRef.current.contains(event.target as Node)
      ) {
        closePanel();
      }
    };

    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClick);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClick);
    };
  }, [activePanel, closePanel]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [currentPath]);

  // Load notifications
  useEffect(() => {
    if (!user?.uid) return;

    const loadNotifications = async () => {
      try {
        setLoadingNotifications(true);
        const [notifs, unread] = await Promise.all([
          getNotificationsForOwner(user.uid),
          getUnreadNotificationsCount(user.uid),
        ]);
        setNotifications(notifs);
        setUnreadCount(unread);
      } catch (error) {
        console.error('Error loading notifications:', error);
      } finally {
        setLoadingNotifications(false);
      }
    };

    loadNotifications();
    
    // Refresh notifications when panel opens
    if (activePanel === 'notifications') {
      loadNotifications();
    }
  }, [user?.uid, activePanel]);

  const handleNotificationClick = async (notification: any) => {
    if (!user?.uid || notification.read) return;

    try {
      await markNotificationRead(notification.id, user.uid);
      // Update local state
      setNotifications(prev =>
        prev.map(n =>
          n.id === notification.id
            ? { ...n, read: true, readAt: new Date().toISOString() }
            : n
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const ribbonLayers: {
    top: string;
    left: string;
    width: string;
    rotate: string;
    skew: string;
    gradient: string;
    opacity: number;
    textClass: string;
  }[] = [
    {
      top: '6%',
      left: '-18%',
      width: '160%',
      rotate: '-12deg',
      skew: '-10deg',
      gradient: 'linear-gradient(120deg, rgba(59,130,246,0.45), rgba(139,92,246,0.08))',
      opacity: 0.55,
      textClass: 'text-white/50',
    },
    {
      top: '42%',
      left: '-25%',
      width: '180%',
      rotate: '9deg',
      skew: '12deg',
      gradient: 'linear-gradient(120deg, rgba(236,72,153,0.18), rgba(14,165,233,0.08))',
      opacity: 0.45,
      textClass: 'text-white/35',
    },
    {
      top: '74%',
      left: '-10%',
      width: '150%',
      rotate: '-4deg',
      skew: '-8deg',
      gradient: 'linear-gradient(120deg, rgba(14,165,233,0.18), rgba(59,130,246,0.08))',
      opacity: 0.5,
      textClass: 'text-slate-200/45',
    },
  ];

  return (
    <div
      className={cn(
        'relative min-h-screen overflow-hidden text-console-ink transition-colors',
        themeMode === 'dark'
          ? 'bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950'
          : 'bg-gradient-to-br from-[#f8fbff] via-white to-[#eef2ff]'
      )}
    >
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 opacity-70" style={backgroundPatternStyles} />
        <div
          className={cn(
            'absolute -left-24 top-16 h-72 w-72 rounded-full blur-[130px]',
            themeMode === 'dark' ? 'bg-sky-900/40' : 'bg-sky-200/40'
          )}
        />
        <div
          className={cn(
            'absolute bottom-10 right-0 h-80 w-80 rounded-full blur-[150px]',
            themeMode === 'dark' ? 'bg-indigo-900/40' : 'bg-indigo-200/50'
          )}
        />
        <div
          className={cn(
            'absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-white to-transparent',
            themeMode === 'dark' && 'from-slate-900'
          )}
        />
        {ribbonLayers.map((layer, index) => (
          <div
            key={`console-ribbon-${index}`}
            className={cn(
              'absolute flex items-center gap-6 rounded-full border border-white/20 px-12 py-4 text-lg font-black uppercase tracking-[0.8em] shadow-[0_25px_65px_rgba(30,64,175,0.12)] backdrop-blur-[2px]',
              layer.textClass
            )}
            style={{
              top: layer.top,
              left: layer.left,
              width: layer.width,
              transform: `rotate(${layer.rotate}) skewY(${layer.skew})`,
              backgroundImage: layer.gradient,
              opacity: layer.opacity,
              maskImage: 'radial-gradient(120% 70% at 50% 50%, rgba(0,0,0,0.95), transparent 80%)',
              WebkitMaskImage: 'radial-gradient(120% 70% at 50% 50%, rgba(0,0,0,0.95), transparent 80%)',
            }}
          >
            {Array.from({ length: 6 }).map((_, wordIndex) => (
              <span key={wordIndex}>Betafy</span>
            ))}
          </div>
        ))}
        <div
          className={cn(
            'absolute -right-20 top-[28%] rotate-12 rounded-[32px] border border-white/40 px-12 py-6 text-4xl font-black uppercase tracking-[0.4em] shadow-[0_25px_55px_rgba(15,23,42,0.15)] backdrop-blur',
            themeMode === 'dark' ? 'bg-white/10 text-slate-100/70' : 'bg-white/30 text-slate-200/60'
          )}
        >
          Betafy
        </div>
      </div>
      <div className="relative z-10 flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-console-stroke bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-console-muted transition hover:bg-console-tint lg:hidden"
              aria-label="Open navigation menu"
              aria-expanded={mobileNavOpen}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden flex-col lg:flex">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-console-muted">
                Betafy Console
              </span>
              <div className="flex items-center text-sm text-console-muted">
                <span>Owner workspace</span>
                <ChevronRight className="mx-2 h-4 w-4" />
                <span className="font-medium text-console-ink">{subtitle ?? title}</span>
              </div>
            </div>
          </div>
          <div className="order-first w-full text-base font-semibold text-console-ink lg:order-none lg:flex lg:flex-1 lg:items-center lg:justify-center lg:text-center">
            {title}
          </div>
          <div ref={actionBarRef} className="flex flex-1 items-center justify-end gap-1">
            {[
              { Icon: HelpCircle, label: 'Help', panel: 'help' as const },
              { Icon: Bell, label: 'Notifications', panel: 'notifications' as const },
              { Icon: Settings, label: 'Settings', panel: 'settings' as const },
            ].map(({ Icon, label, panel }) => {
              const isNotifications = panel === 'notifications';
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => togglePanel(panel)}
                  className={cn(
                    'relative inline-flex h-10 w-10 items-center justify-center rounded-full text-console-muted transition',
                    activePanel === panel ? 'bg-[#e8f0fe] text-[#1a73e8]' : 'hover:bg-console-tint'
                  )}
                  aria-label={label}
                  aria-pressed={activePanel === panel}
                >
                  <Icon className="h-5 w-5" />
                  {isNotifications && unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleThemeSelection(themeMode === 'light' ? 'dark' : 'light')}
              className={cn(
                'inline-flex h-10 w-10 items-center justify-center rounded-full text-console-muted transition',
                themeMode === 'dark'
                  ? 'bg-slate-900 text-amber-300 border border-slate-700'
                  : 'hover:bg-console-tint'
              )}
              aria-label={themeMode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {themeMode === 'light' ? (
                <MoonStar className="h-5 w-5" />
              ) : (
                <SunMedium className="h-5 w-5" />
              )}
            </button>
            <div className="ml-2 hidden items-center gap-3 rounded-full bg-console-tint px-4 py-1.5 text-sm font-medium text-console-ink sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a73e8] text-white">
                {userInitials}
              </div>
              <div className="text-left">
                <p className="leading-tight">{userEmail}</p>
                <p className="text-xs text-console-muted">
                  {user?.displayName || 'App owner'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="ml-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-console-muted transition hover:bg-red-50 hover:text-red-600"
              aria-label="Logout"
              title="Logout"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
        {activePanel && (
          <div className="relative">
            <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-end px-4 sm:px-6">
              <div
                ref={panelRef}
                className={cn(
                  'pointer-events-auto mt-3 w-full max-w-[420px] rounded-[28px] border border-[rgba(26,115,232,0.15)] bg-white/95 p-4 shadow-[0_25px_65px_rgba(30,64,175,0.18)] backdrop-blur dark:border-slate-800/80 dark:bg-slate-900',
                  activePanel === 'settings' ? 'max-w-[520px] p-6' : 'max-w-[420px]'
                )}
                role="dialog"
                aria-label={`${activePanel} panel`}
              >
                {activePanel === 'help' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-gradient-to-r from-[#1a73e8] via-[#7c3aed] to-[#f97316] px-4 py-3 text-white shadow-inner">
                      <p className="text-xs uppercase tracking-[0.3em] text-white/70">Why Betafy</p>
                      <p className="text-lg font-semibold">Ship confidently with curated testers</p>
                    </div>
                    <p className="text-sm text-console-muted">
                      Betafy pairs your roadmap with vetted product-minded testers who record real usage,
                      uncover friction, and loop insights back into your design sprints.
                    </p>
                    <ul className="space-y-3 text-sm">
                      {[
                        'Match with the exact device profiles you need (50k+ pool).',
                        'See Play-Console style QA signals, payment health, and tester streaks.',
                        'Invite teammates to co-manage gigs, invoices, and release notes.',
                      ].map(point => (
                        <li key={point} className="flex items-start gap-2">
                          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#1a73e8]" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-3">
                      <Button onClick={closePanel}>Launch quick tour</Button>
                      <Button variant="ghost" onClick={closePanel} className="text-[#7c3aed]">
                        Talk to Betafy crew
                      </Button>
                    </div>
                  </div>
                )}
                {activePanel === 'notifications' && (
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-console-muted">Pulse</p>
                      <p className="text-lg font-semibold text-console-ink">Live notifications</p>
                      {unreadCount > 0 && (
                        <p className="text-sm text-amber-600 mt-1">
                          {unreadCount} unread {unreadCount === 1 ? 'notification' : 'notifications'}
                        </p>
                      )}
                    </div>
                    {loadingNotifications ? (
                      <div className="flex items-center justify-center py-8">
                        <p className="text-sm text-console-muted">Loading notifications...</p>
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-console-stroke bg-white/80 p-8 text-center dark:border-slate-800 dark:bg-slate-900/60">
                        <p className="text-sm font-semibold text-console-ink">No notifications</p>
                        <p className="text-xs text-console-muted mt-1">You&apos;re all caught up!</p>
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-[500px] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                        {notifications.map(notification => {
                          const isUnread = !notification.read;
                          return (
                            <div
                              key={notification.id}
                              onClick={() => handleNotificationClick(notification)}
                              className={cn(
                                "rounded-2xl border p-3 shadow-[0_10px_30px_rgba(15,23,42,0.08)] cursor-pointer transition-all hover:shadow-lg",
                                isUnread
                                  ? "border-[#1a73e8]/50 bg-[#e8f0fe]/50 dark:border-blue-500/50 dark:bg-blue-900/20"
                                  : "border-console-stroke bg-white/80 dark:border-slate-800 dark:bg-slate-900/60"
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <p className={cn(
                                      "text-sm font-semibold",
                                      isUnread ? "text-[#1a73e8]" : "text-console-ink"
                                    )}>
                                      {notification.title}
                                    </p>
                                    {isUnread && (
                                      <span className="h-2 w-2 rounded-full bg-[#1a73e8] flex-shrink-0" />
                                    )}
                                  </div>
                                  <p className="text-sm text-console-muted line-clamp-2">{notification.message}</p>
                                  {notification.metadata?.gigName && (
                                    <p className="text-xs text-console-muted mt-1">
                                      Gig: {notification.metadata.gigName}
                                    </p>
                                  )}
                                  {notification.metadata?.amount && (
                                    <p className="text-xs font-semibold text-[#1a73e8] mt-1">
                                      Amount: ₹{notification.metadata.amount.toLocaleString()}
                                    </p>
                                  )}
                                </div>
                                <span className="text-xs text-console-muted whitespace-nowrap flex-shrink-0">
                                  {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                                </span>
                              </div>
                              {notification.type === 'payment_reminder' && (
                                <span className="mt-2 inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                                  Payment Reminder
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <div className="flex items-center justify-between rounded-2xl bg-console-tint px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-console-ink">Notification Center</p>
                        <p className="text-xs text-console-muted">Click notifications to mark as read</p>
                      </div>
                    </div>
                  </div>
                )}
                {activePanel === 'settings' && (
                  <div className="space-y-5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-console-muted">
                        Owner settings
                      </p>
                      <p className="text-lg font-semibold text-console-ink">Workspace & theme</p>
                    </div>

                    {/* Workspace summary */}
                    <div className="rounded-3xl border border-console-stroke bg-console-tint/60 p-5 shadow-[0_18px_45px_rgba(60,64,67,0.08)] dark:border-slate-800 dark:bg-slate-900/70">
                      <div className="flex flex-wrap items-start gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1a73e8] text-base font-semibold text-white shadow-md">
                          {ownerWorkspace.workspaceName
                            .split(' ')
                            .filter(Boolean)
                            .map(name => name[0])
                            .join('')
                            .toUpperCase()}
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-base font-semibold text-console-ink">
                              {ownerWorkspace.workspaceName}
                            </p>
                            <Badge variant="secondary" className="rounded-full border border-[#1a73e8]/30 bg-[#e8f0fe] text-[11px] font-semibold text-[#1a73e8]">
                              Owner workspace
                            </Badge>
                          </div>
                          <p className="text-sm text-console-muted">{ownerWorkspace.tagline}</p>
                          <div className="mt-3 flex flex-wrap gap-3 text-xs">
                            <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-console-ink shadow-sm dark:bg-slate-900/70">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              {ownerWorkspace.company}
                            </span>
                            <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-console-muted shadow-sm dark:bg-slate-900/70">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#1a73e8]" />
                              {ownerWorkspace.contactEmail}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-console-stroke p-4">
                      <p className="text-sm font-semibold text-console-muted">Theme</p>
                      <div className="mt-3 flex flex-wrap gap-3">
                        {(['light', 'dark'] as const).map(mode => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => handleThemeSelection(mode)}
                            className={cn(
                              'flex-1 rounded-2xl border-2 p-3 text-left text-sm font-semibold capitalize transition',
                              themeMode === mode
                                ? 'border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8]'
                                : 'border-transparent bg-console-tint text-console-muted hover:border-console-stroke'
                            )}
                          >
                            {mode} mode
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <nav className="border-b border-console-stroke bg-white/90 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 lg:hidden">
        <div className="mx-auto w-full max-w-[1500px] px-4 sm:px-6">
          <div className="flex gap-3 overflow-x-auto pb-1">
            {flattenedNav.map(item => {
              const isRootDashboard = item.baseHref === '/dashboard';
              const isActive = isRootDashboard
                ? currentPath === item.baseHref
                : currentPath?.startsWith(item.baseHref);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn(
                    'flex min-w-fit items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition',
                    isActive
                      ? 'border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8]'
                      : 'border-transparent bg-console-tint text-console-muted hover:border-console-stroke'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="flex-1">
      <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-6 px-4 py-6 sm:px-6 lg:h-[calc(100vh-4.25rem)] lg:overflow-hidden lg:flex-row lg:gap-8 lg:px-8">
        <aside className="lg:sticky lg:top-[4.25rem] lg:self-start hidden h-full max-h-[calc(100vh-4.25rem)] w-full shrink-0 flex-col gap-4 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] rounded-3xl border border-console-stroke bg-gradient-to-br from-white via-white to-slate-50/50 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] backdrop-blur-sm dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 dark:border-slate-800 lg:flex lg:w-64">
          <div className="space-y-5 flex-1">
            {NAV_GROUPS.map((group, groupIndex) => (
              <NavGroup key={group.title} group={group} currentPath={currentPath} isFirst={groupIndex === 0} />
            ))}
          </div>
          <div className="pt-4 border-t border-console-stroke dark:border-slate-700">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full group relative block overflow-hidden rounded-xl border border-red-200 dark:border-red-800 bg-white/80 dark:bg-slate-800/50 p-3 text-sm transition-all duration-200 hover:border-red-300 dark:hover:border-red-700 hover:bg-red-50 dark:hover:bg-red-950/20 hover:shadow-md"
            >
              <div className="relative flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 transition-all duration-200 group-hover:bg-red-100 dark:group-hover:bg-red-900/40">
                  <LogOut className="h-4 w-4" />
                </div>
                <span className="font-semibold text-sm text-red-600 dark:text-red-400">Logout</span>
              </div>
            </button>
          </div>
        </aside>

        <main className="flex-1 space-y-6 lg:h-full lg:overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] lg:pr-1">
          {actions && (
            <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-console-stroke bg-white px-6 py-4 shadow-[0_18px_45px_rgba(60,64,67,0.08)] dark:border-slate-800 dark:bg-slate-900">
              <div>
                <p className="text-sm font-semibold text-console-muted uppercase tracking-wide">Page actions</p>
                <p className="text-base font-medium text-console-ink">{subtitle ?? title}</p>
              </div>
              <div className="flex flex-1 justify-end gap-3">{actions}</div>
            </div>
          )}
          {children}
        </main>
      </div>
      </div>

        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            onClick={() => setMobileNavOpen(false)}
          >
            <div className="flex-1 bg-black/30 backdrop-blur-sm" />
            <div
              className="flex h-full w-[min(80vw,320px)] flex-col gap-6 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] border-l border-console-stroke bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
              onClick={event => event.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-console-muted">Navigate</p>
                  <p className="text-base font-semibold text-console-ink">{subtitle ?? title}</p>
                </div>
                <button
                  type="button"
                  className="rounded-full border border-console-stroke p-2 text-console-muted transition hover:bg-console-tint"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation menu"
                >
                  <ChevronRight className="h-4 w-4 rotate-180" />
                </button>
              </div>
              <div className="space-y-5 flex-1">
                {NAV_GROUPS.map(group => (
                  <NavGroup key={group.title} group={group} currentPath={currentPath} onNavigate={() => setMobileNavOpen(false)} />
                ))}
              </div>
              <div className="pt-4 border-t border-console-stroke dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    handleLogout();
                  }}
                  className="w-full group relative block overflow-hidden rounded-xl border border-red-200 dark:border-red-800 bg-white/80 dark:bg-slate-800/50 p-3 text-sm transition-all duration-200 hover:border-red-300 dark:hover:border-red-700 hover:bg-red-50 dark:hover:bg-red-950/20 hover:shadow-md"
                >
                  <div className="relative flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 transition-all duration-200 group-hover:bg-red-100 dark:group-hover:bg-red-900/40">
                      <LogOut className="h-4 w-4" />
                    </div>
                    <span className="font-semibold text-sm text-red-600 dark:text-red-400">Logout</span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

type NavGroupProps = {
  group: (typeof NAV_GROUPS)[number];
  currentPath?: string | null;
  onNavigate?: () => void;
  isFirst?: boolean;
};

function NavGroup({ group, currentPath, onNavigate, isFirst }: NavGroupProps) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-console-muted dark:text-slate-400 mb-2.5">
        {group.title}
      </p>
      <div className="space-y-1.5">
        {group.items.map(item => {
          const baseHref = item.href.split('?')[0];
          const isRootDashboard = baseHref === '/dashboard';
          const isActive = isRootDashboard
            ? currentPath === baseHref
            : currentPath?.startsWith(baseHref);
          const Icon = item.icon;
          const isExternal = item.href.startsWith('http');
          
          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={onNavigate}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              className={cn(
                'group relative block overflow-hidden rounded-xl border p-3 text-sm transition-all duration-200',
                isActive
                  ? 'border-[rgba(26,115,232,0.4)] bg-gradient-to-br from-[rgba(26,115,232,0.12)] to-[rgba(26,115,232,0.06)] text-[#1a73e8] shadow-[0_8px_24px_rgba(26,115,232,0.2)]'
                  : 'border-console-stroke/50 bg-white/80 text-console-muted shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:border-[rgba(26,115,232,0.3)] hover:bg-gradient-to-br hover:from-white hover:to-slate-50/80 hover:shadow-[0_4px_12px_rgba(26,115,232,0.12)] dark:bg-slate-800/50 dark:border-slate-700 dark:hover:bg-slate-800/80'
              )}
            >
              <div className="relative flex items-center gap-3">
                {Icon && (
                  <div
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-lg border transition-all duration-200 flex-shrink-0',
                      isActive
                        ? 'border-[rgba(26,115,232,0.5)] bg-gradient-to-br from-[#1a73e8] to-[#7c3aed] text-white shadow-md'
                        : 'border-console-stroke/60 bg-gradient-to-br from-slate-50 to-white text-console-muted group-hover:border-[rgba(26,115,232,0.4)] group-hover:bg-gradient-to-br group-hover:from-[#1a73e8]/10 group-hover:to-[#7c3aed]/5 group-hover:text-[#1a73e8] dark:bg-slate-700/50 dark:border-slate-600'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                )}
                <p
                  className={cn(
                    'font-semibold text-sm',
                    isActive ? 'text-[#1a73e8] dark:text-blue-400' : 'text-console-ink dark:text-slate-200'
                  )}
                >
                  {item.label}
                </p>
                {isExternal && (
                  <ExternalLink className="h-3.5 w-3.5 text-console-muted flex-shrink-0 ml-auto" />
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function ConsoleShell(props: ConsoleShellProps) {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ConsoleShellContent {...props} />
    </Suspense>
  );
}


