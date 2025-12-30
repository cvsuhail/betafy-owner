'use client';

import { useState, useEffect, useCallback, ComponentProps } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { format, formatDistanceToNow } from 'date-fns';
import { Activity, AlertTriangle, ArrowRight, BookOpen, Clock, Code, ExternalLink, RefreshCw, Settings, ShieldCheck, Users } from 'lucide-react';

import { ConsoleShell } from '@/components/layout/console-shell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/components/auth-provider';
import { getGigsByOwner } from '@/lib/firestore';
import type { Gig } from '@/lib/gig-types';

// Status mapping for both old and new structures
const STATUS_META: Record<string, { label: string; badge: ComponentProps<typeof Badge>['variant']; description: string }> = {
  inactive: { label: 'Inactive', badge: 'outline', description: 'Drafted, waiting for payment' },
  draft: { label: 'Draft', badge: 'outline', description: 'Drafted, waiting for payment' },
  active: { label: 'Recruiting', badge: 'secondary', description: 'Open for testers' },
  ready_to_test: { label: 'Ready to Test', badge: 'warning', description: 'All testers joined' },
  running: { label: 'Running', badge: 'success', description: 'In flight (14-day cycle)' },
  testing_started: { label: 'Testing', badge: 'success', description: 'In flight (14-day cycle)' },
  completed: { label: 'Completed', badge: 'neutral', description: 'Testing finished' },
  cancelled: { label: 'Cancelled', badge: 'outline', description: 'Cancelled' },
};

export default function DashboardPage() {
  const router = useRouter();
  const [gigs, setGigs] = useState<any[]>([]);
  const [loadingGigs, setLoadingGigs] = useState(true);
  const { user, loading } = useAuth();

  const loadGigs = useCallback(async () => {
    if (!user) return;

    try {
      setLoadingGigs(true);
      const ownerGigs = await getGigsByOwner(user.uid);
      console.log('Loaded gigs:', ownerGigs); // Debug log
      setGigs(ownerGigs || []);
    } catch (error) {
      console.error('Error loading gigs:', error);
      setGigs([]); // Set empty array on error
    } finally {
      setLoadingGigs(false);
    }
  }, [user]);

  useEffect(() => {
    if (loading) {
      return;
    }
    if (!user) {
      router.push('/login');
      return;
    }

    loadGigs();
  }, [router, user, loading, loadGigs]);

  // Helper to get status (support both old and new structures)
  const getGigStatus = (gig: any) => gig.gigStatus || gig.status || 'draft';
  const getGigTitle = (gig: any) => gig.gigName || gig.title || 'Untitled Gig';
  const getGigDescription = (gig: any) => gig.gigDescription || gig.description || '';
  const getCurrentTesters = (gig: any) => gig.assignedTestersCount || gig.currentTesters || 0;
  const getRequiredTesters = (gig: any) => gig.requiredTestersNumber || gig.requiredTesters || 0;
  const getTechStack = (gig: any) => {
    if (typeof gig.techStack === 'string') return gig.techStack;
    if (Array.isArray(gig.techStack)) return gig.techStack.join(' • ');
    return 'N/A';
  };
  const getCreatedDate = (gig: any) => gig.createdDate || gig.createdAt || new Date().toISOString();
  const getPaymentStatus = (gig: any) => gig.paymentStatus || 'pending';
  const getTesters = (gig: any) => {
    if (!gig || !gig.testers) return [];
    // Ensure we always return an array, even if Firestore stored testers as an object/map
    if (Array.isArray(gig.testers)) return gig.testers;
    if (typeof gig.testers === 'object') {
      return Object.values(gig.testers);
    }
    return [];
  };
  const getGigId = (gig: any) => gig.id || gig.firestoreId || '';

  // Calculate gigs created this week
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const gigsThisWeek = gigs.filter(g => {
    const createdDate = new Date(getCreatedDate(g));
    return createdDate >= oneWeekAgo;
  }).length;

  const stats = {
    total: gigs.length,
    active: gigs.filter(g => {
      const status = getGigStatus(g);
      return ['active', 'ready_to_test', 'testing_started', 'running'].includes(status);
    }).length,
    completed: gigs.filter(g => getGigStatus(g) === 'completed').length,
    totalTesters: gigs.reduce((sum, g) => sum + getCurrentTesters(g), 0),
    totalRequiredTesters: gigs.reduce((sum, g) => sum + getRequiredTesters(g), 0),
    pendingPayments: gigs.filter(g => getPaymentStatus(g) === 'pending').length,
    gigsThisWeek,
  };

  const readiness = {
    readyToStart: gigs.filter(g => getGigStatus(g) === 'ready_to_test').length,
    inTesting: gigs.filter(g => {
      const status = getGigStatus(g);
      return status === 'testing_started' || status === 'running';
    }).length,
    pendingApprovals: gigs.reduce((sum, g) => {
      const testers = getTesters(g);
      return sum + testers.filter((t: any) => (t.status === 'pending' || t.status === 'inactive')).length;
    }, 0),
  };

  const activityFeed = gigs
    .map(gig => {
      const status = getGigStatus(gig);
      return {
        id: getGigId(gig),
        title: getGigTitle(gig),
        status: STATUS_META[status]?.label || status,
        testers: `${getCurrentTesters(gig)}/${getRequiredTesters(gig)} testers`,
        timestamp: formatDistanceToNow(new Date(getCreatedDate(gig)), { addSuffix: true }),
      };
    })
    .slice(0, 4);

  if (loading || !user || loadingGigs) {
    return (
      <ConsoleShell title="Quality overview" subtitle="Dashboard">
        <div className="flex items-center justify-center p-8">
          <p className="text-console-muted">Loading...</p>
        </div>
      </ConsoleShell>
    );
  }

  const totalPendingActions = readiness.pendingApprovals + stats.pendingPayments;
  const seatsRemaining = Math.max(0, stats.totalRequiredTesters - stats.totalTesters);

  const metricCards = [
    {
      label: 'Active tracks',
      value: stats.active,
      delta: stats.gigsThisWeek > 0 ? `+${stats.gigsThisWeek} this week` : '0 this week',
      description: 'Recruiting & testing',
      icon: ShieldCheck,
      badge: 'secondary' as const,
    },
    {
      label: 'Testers engaged',
      value: stats.totalTesters,
      delta: `${seatsRemaining} seats remaining`,
      description: 'Across all gigs',
      icon: Users,
      badge: 'outline' as const,
    },
    {
      label: 'Pending actions',
      value: totalPendingActions,
      delta: `${readiness.pendingApprovals} approvals, ${stats.pendingPayments} billing`,
      description: 'Approvals & payments',
      icon: AlertTriangle,
      badge: 'warning' as const,
    },
  ];

  return (
    <ConsoleShell
      title="Quality overview"
      subtitle="Dashboard"
      actions={
        <>
          <Button
            variant="outline"
            onClick={loadGigs}
            disabled={loadingGigs}
            title="Refresh gigs"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${loadingGigs ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="secondary" asChild>
            <Link href="/gigs/create">Create gig</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link href="/dashboard?panel=settings">
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </Link>
          </Button>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {metricCards.map((metric, index) => (
              <div
                key={metric.label}
                className="group relative overflow-hidden rounded-3xl border border-console-stroke bg-white dark:bg-[#0f172a] dark:border-[#1e293b] p-6 shadow-[0_15px_40px_rgba(60,64,67,0.08)] dark:shadow-[0_15px_40px_rgba(0,0,0,0.4)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(60,64,67,0.12)] dark:hover:shadow-[0_20px_50px_rgba(26,115,232,0.15)]"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-[#e8f0fe]/0 via-[#e8f0fe]/0 to-[#e8f0fe]/30 dark:from-[#1a73e8]/0 dark:via-[#1a73e8]/0 dark:to-[#1a73e8]/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <div className="relative">
                  <div className="flex items-center justify-between text-xs font-semibold uppercase text-console-muted">
                    {metric.label}
                    <div className="rounded-full bg-[#e8f0fe] dark:bg-[#1e3a5f] p-2 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                      <metric.icon className="h-4 w-4 text-[#1a73e8] dark:text-[#8ab4f8]" />
                    </div>
                  </div>
                  <div className="mt-4 flex items-baseline gap-3">
                    <span className="text-4xl font-bold text-[#174ea6] dark:text-[#8ab4f8] transition-transform duration-300 group-hover:scale-105">{metric.value}</span>
                    <Badge variant={metric.badge} className="transition-transform duration-300 group-hover:scale-105">{metric.delta}</Badge>
                  </div>
                  <p className="mt-3 text-sm text-console-muted">{metric.description}</p>
                </div>
              </div>
            ))}
          </div>

          <Card className="border-none bg-transparent shadow-none">
            <CardHeader className="px-0">
              <CardTitle className="text-xl font-semibold text-console-ink">Gig pipeline</CardTitle>
              <CardDescription>Track release health across every testing gig</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-0">
              {gigs.length === 0 && !loadingGigs && (
                <div className="rounded-2xl border border-dashed border-console-stroke dark:border-[#334155] bg-white dark:bg-[#0f172a] p-8 text-center">
                  <p className="text-base font-semibold text-console-ink dark:text-[#f1f5f9]">No gigs yet</p>
                  <p className="text-sm text-console-muted mb-4">
                    Start a new test track to see release readiness metrics.
                  </p>
                  <Button asChild>
                    <Link href="/gigs/create">Create your first gig</Link>
                  </Button>
                </div>
              )}

              {loadingGigs && gigs.length === 0 && (
                <div className="rounded-2xl border border-dashed border-console-stroke dark:border-[#334155] bg-white dark:bg-[#0f172a] p-8 text-center">
                  <p className="text-sm text-console-muted">Loading gigs...</p>
                </div>
              )}

              {gigs.map((gig, index) => {
                const status = getGigStatus(gig);
                const meta = STATUS_META[status] || STATUS_META['draft'];
                const gigId = getGigId(gig);
                const progress = gig.gigProgress !== undefined ? Math.round(gig.gigProgress * 14) : gig.currentDay;
                const testerProgress = getRequiredTesters(gig) > 0 
                  ? (getCurrentTesters(gig) / getRequiredTesters(gig)) * 100 
                  : 0;
                
                return (
                  <Link
                    key={gigId}
                    href={`/gigs/${gigId}`}
                    className="group relative flex flex-col gap-4 overflow-hidden rounded-3xl border border-console-stroke dark:border-[#1e293b] bg-white dark:bg-[#0f172a] p-6 shadow-[0_10px_30px_rgba(32,33,36,0.08)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.4)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(32,33,36,0.15)] dark:hover:shadow-[0_20px_50px_rgba(26,115,232,0.15)]"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-[#e8f0fe]/0 via-transparent to-[#e8f0fe]/20 dark:from-[#1a73e8]/0 dark:via-transparent dark:to-[#1a73e8]/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    <div className="relative">
                      <div className="flex flex-wrap items-center gap-3">
                        <p className="text-xl font-bold text-console-ink dark:text-[#f1f5f9] transition-colors duration-300 group-hover:text-[#1a73e8] dark:group-hover:text-[#8ab4f8]">{getGigTitle(gig)}</p>
                        <Badge variant={meta.badge} className="transition-transform duration-300 group-hover:scale-105">{meta.label}</Badge>
                        <span className="text-sm text-console-muted">{meta.description}</span>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-6 text-sm text-console-muted">
                        <div className="flex items-center gap-2 rounded-full bg-[#e8f0fe] dark:bg-[#1e3a5f] px-3 py-1.5 transition-colors duration-300 group-hover:bg-[#d2e3fc] dark:group-hover:bg-[#1e4a7e]">
                          <Users className="h-4 w-4 text-[#1a73e8] dark:text-[#8ab4f8]" />
                          <span className="font-medium text-console-ink dark:text-[#f1f5f9]">{getCurrentTesters(gig)}/{getRequiredTesters(gig)}</span>
                          <span className="text-console-muted">testers</span>
                        </div>
                        <div className="flex items-center gap-2 rounded-full bg-console-tint dark:bg-[#1e293b] px-3 py-1.5">
                          <Clock className="h-4 w-4" />
                          {progress ? `Day ${progress}/14` : 'Waiting to start'}
                        </div>
                        <div className="flex items-center gap-2 rounded-full bg-console-tint dark:bg-[#1e293b] px-3 py-1.5">
                          <ShieldCheck className="h-4 w-4" />
                          Payment {getPaymentStatus(gig) === 'paid' || getPaymentStatus(gig) === 'completed' ? 'cleared' : 'pending'}
                        </div>
                      </div>
                      {getRequiredTesters(gig) > 0 && (
                        <div className="mt-4">
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="text-console-muted">Tester progress</span>
                            <span className="font-semibold text-console-ink dark:text-[#f1f5f9]">{Math.round(testerProgress)}%</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-console-tint dark:bg-[#1e293b]">
                            <div 
                              className="h-full rounded-full bg-gradient-to-r from-[#1a73e8] to-[#4285f4] dark:from-[#8ab4f8] dark:to-[#5a9ef8] transition-all duration-500"
                              style={{ width: `${testerProgress}%` }}
                            />
                          </div>
                        </div>
                      )}
                      <div className="mt-4 flex items-center justify-between border-t border-console-stroke dark:border-[#1e293b] pt-4 text-sm">
                        <div>
                          <p className="font-semibold text-console-ink dark:text-[#f1f5f9]">{getTechStack(gig)}</p>
                          <p className="text-console-muted">Created {format(new Date(getCreatedDate(gig)), 'MMM dd, yyyy')}</p>
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-full bg-[#e8f0fe] dark:bg-[#1e3a5f] px-4 py-2 text-[#1a73e8] dark:text-[#8ab4f8] transition-all duration-300 group-hover:bg-[#1a73e8] dark:group-hover:bg-[#4285f4] group-hover:text-white">
                          <span className="font-medium">View details</span>
                          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Activity timeline</CardTitle>
              <CardDescription>Latest updates across your workspace</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {activityFeed.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-console-stroke dark:border-[#334155] bg-gradient-to-br from-console-tint to-white dark:from-[#0f172a] dark:to-[#1e293b] p-8 text-center">
                  <Activity className="mx-auto h-12 w-12 text-console-muted opacity-50" />
                  <p className="mt-4 text-sm font-medium text-console-ink dark:text-[#f1f5f9]">No recent activity</p>
                  <p className="mt-1 text-xs text-console-muted">Activity will appear here as your gigs progress</p>
                </div>
              ) : (
                activityFeed.map((item, index) => (
                  <div
                    key={item.id}
                    className="group flex flex-col gap-2 rounded-2xl border border-console-stroke dark:border-[#1e293b] bg-white dark:bg-[#0f172a] px-4 py-3 transition-all duration-300 hover:border-[#1a73e8]/30 dark:hover:border-[#8ab4f8]/30 hover:bg-[#e8f0fe]/30 dark:hover:bg-[#1e3a5f]/30 hover:shadow-md dark:hover:shadow-[0_4px_12px_rgba(26,115,232,0.15)] sm:flex-row sm:items-center sm:justify-between"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-console-ink dark:text-[#f1f5f9] transition-colors duration-300 group-hover:text-[#1a73e8] dark:group-hover:text-[#8ab4f8]">{item.title}</p>
                      <p className="text-sm text-console-muted">
                        {item.status} • {item.testers}
                      </p>
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wide text-console-muted">{item.timestamp}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="bg-white dark:bg-[#0f172a] shadow-[0_18px_45px_rgba(60,64,67,0.08)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.4)]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-[#1a73e8] dark:text-[#8ab4f8]" />
                How AppReady Works
              </CardTitle>
              <CardDescription>Learn about our beta testing platform</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-4 text-sm text-console-ink dark:text-[#f1f5f9]">
                <div>
                  <p className="font-semibold mb-2 text-base">Streamlined Beta Testing</p>
                  <p className="text-console-muted leading-relaxed">
                    AppReady connects you with vetted product-minded testers who provide real usage insights during structured 14-day testing cycles. 
                    Track tester engagement, monitor app health, and gather actionable feedback to improve your product.
                  </p>
                </div>
                
                <div className="space-y-2">
                  <p className="font-semibold mb-2 text-base">The Testing Flow</p>
                  <ul className="space-y-2 text-console-muted">
                    <li className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#1a73e8] dark:bg-[#8ab4f8] flex-shrink-0" />
                      <span><strong className="text-console-ink dark:text-[#f1f5f9]">Create a gig:</strong> Define your testing requirements, tech stack, and tester count</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#1a73e8] dark:bg-[#8ab4f8] flex-shrink-0" />
                      <span><strong className="text-console-ink dark:text-[#f1f5f9]">Testers join:</strong> Vetted testers apply and you approve the best matches</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#1a73e8] dark:bg-[#8ab4f8] flex-shrink-0" />
                      <span><strong className="text-console-ink dark:text-[#f1f5f9]">SDK integration:</strong> Testers install your app and enter claim codes to link their devices</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#1a73e8] dark:bg-[#8ab4f8] flex-shrink-0" />
                      <span><strong className="text-console-ink dark:text-[#f1f5f9]">14-day cycle:</strong> Track daily heartbeats, usage analytics, and tester engagement</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#1a73e8] dark:bg-[#8ab4f8] flex-shrink-0" />
                      <span><strong className="text-console-ink dark:text-[#f1f5f9]">Insights & analytics:</strong> View Play-Console style metrics, payment health, and tester streaks</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-2 border-t border-console-stroke dark:border-[#1e293b]">
                  <p className="font-semibold mb-3 text-base">Get Started</p>
                  <div className="flex flex-col gap-2">
                    <Button variant="secondary" asChild className="justify-start">
                      <Link href="/sdk-integration">
                        <Code className="mr-2 h-4 w-4" />
                        SDK Integration Guide
                        <ExternalLink className="ml-2 h-3 w-3" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </ConsoleShell>
  );
}

type ReadinessRowProps = {
  title: string;
  value: string;
  description: string;
};

function ReadinessRow({ title, value, description }: ReadinessRowProps) {
  return (
    <div className="group flex flex-col gap-2 rounded-2xl border border-console-stroke dark:border-[#1e293b] bg-white dark:bg-[#0f172a] px-4 py-3 transition-all duration-300 hover:border-[#1a73e8]/30 dark:hover:border-[#8ab4f8]/30 hover:bg-[#e8f0fe]/30 dark:hover:bg-[#1e3a5f]/30 hover:shadow-sm dark:hover:shadow-[0_4px_12px_rgba(26,115,232,0.15)] sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-semibold text-console-ink dark:text-[#f1f5f9] transition-colors duration-300 group-hover:text-[#1a73e8] dark:group-hover:text-[#8ab4f8]">{title}</p>
        <p className="text-sm text-console-muted">{description}</p>
      </div>
      <span className="text-sm font-bold text-[#174ea6] dark:text-[#8ab4f8] transition-transform duration-300 group-hover:scale-105">{value}</span>
    </div>
  );
}