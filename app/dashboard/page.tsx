'use client';

import { useState, useEffect, useCallback, ComponentProps } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { format, formatDistanceToNow } from 'date-fns';
import { Activity, AlertTriangle, ArrowRight, Clock, RefreshCw, Settings, ShieldCheck, Users } from 'lucide-react';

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
                className="group relative overflow-hidden rounded-3xl border border-console-stroke bg-white p-6 shadow-[0_15px_40px_rgba(60,64,67,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(60,64,67,0.12)]"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-[#e8f0fe]/0 via-[#e8f0fe]/0 to-[#e8f0fe]/30 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <div className="relative">
                  <div className="flex items-center justify-between text-xs font-semibold uppercase text-console-muted">
                    {metric.label}
                    <div className="rounded-full bg-[#e8f0fe] p-2 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                      <metric.icon className="h-4 w-4 text-[#1a73e8]" />
                    </div>
                  </div>
                  <div className="mt-4 flex items-baseline gap-3">
                    <span className="text-4xl font-bold text-[#174ea6] transition-transform duration-300 group-hover:scale-105">{metric.value}</span>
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
                <div className="rounded-2xl border border-dashed border-console-stroke bg-white p-8 text-center">
                  <p className="text-base font-semibold text-console-ink">No gigs yet</p>
                  <p className="text-sm text-console-muted mb-4">
                    Start a new test track to see release readiness metrics.
                  </p>
                  <Button asChild>
                    <Link href="/gigs/create">Create your first gig</Link>
                  </Button>
                </div>
              )}

              {loadingGigs && gigs.length === 0 && (
                <div className="rounded-2xl border border-console-stroke bg-white p-8 text-center">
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
                    className="group relative flex flex-col gap-4 overflow-hidden rounded-3xl border border-console-stroke bg-white p-6 shadow-[0_10px_30px_rgba(32,33,36,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(32,33,36,0.15)]"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-[#e8f0fe]/0 via-transparent to-[#e8f0fe]/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    <div className="relative">
                      <div className="flex flex-wrap items-center gap-3">
                        <p className="text-xl font-bold text-console-ink transition-colors duration-300 group-hover:text-[#1a73e8]">{getGigTitle(gig)}</p>
                        <Badge variant={meta.badge} className="transition-transform duration-300 group-hover:scale-105">{meta.label}</Badge>
                        <span className="text-sm text-console-muted">{meta.description}</span>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-6 text-sm text-console-muted">
                        <div className="flex items-center gap-2 rounded-full bg-[#e8f0fe] px-3 py-1.5 transition-colors duration-300 group-hover:bg-[#d2e3fc]">
                          <Users className="h-4 w-4 text-[#1a73e8]" />
                          <span className="font-medium text-console-ink">{getCurrentTesters(gig)}/{getRequiredTesters(gig)}</span>
                          <span className="text-console-muted">testers</span>
                        </div>
                        <div className="flex items-center gap-2 rounded-full bg-console-tint px-3 py-1.5">
                          <Clock className="h-4 w-4" />
                          {progress ? `Day ${progress}/14` : 'Waiting to start'}
                        </div>
                        <div className="flex items-center gap-2 rounded-full bg-console-tint px-3 py-1.5">
                          <ShieldCheck className="h-4 w-4" />
                          Payment {getPaymentStatus(gig) === 'paid' || getPaymentStatus(gig) === 'completed' ? 'cleared' : 'pending'}
                        </div>
                      </div>
                      {getRequiredTesters(gig) > 0 && (
                        <div className="mt-4">
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="text-console-muted">Tester progress</span>
                            <span className="font-semibold text-console-ink">{Math.round(testerProgress)}%</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-console-tint">
                            <div 
                              className="h-full rounded-full bg-gradient-to-r from-[#1a73e8] to-[#4285f4] transition-all duration-500"
                              style={{ width: `${testerProgress}%` }}
                            />
                          </div>
                        </div>
                      )}
                      <div className="mt-4 flex items-center justify-between border-t border-console-stroke pt-4 text-sm">
                        <div>
                          <p className="font-semibold text-console-ink">{getTechStack(gig)}</p>
                          <p className="text-console-muted">Created {format(new Date(getCreatedDate(gig)), 'MMM dd, yyyy')}</p>
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-full bg-[#e8f0fe] px-4 py-2 text-[#1a73e8] transition-all duration-300 group-hover:bg-[#1a73e8] group-hover:text-white">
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
                <div className="rounded-2xl border border-dashed border-console-stroke bg-gradient-to-br from-console-tint to-white p-8 text-center">
                  <Activity className="mx-auto h-12 w-12 text-console-muted opacity-50" />
                  <p className="mt-4 text-sm font-medium text-console-ink">No recent activity</p>
                  <p className="mt-1 text-xs text-console-muted">Activity will appear here as your gigs progress</p>
                </div>
              ) : (
                activityFeed.map((item, index) => (
                  <div
                    key={item.id}
                    className="group flex flex-col gap-2 rounded-2xl border border-console-stroke bg-white px-4 py-3 transition-all duration-300 hover:border-[#1a73e8]/30 hover:bg-[#e8f0fe]/30 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-console-ink transition-colors duration-300 group-hover:text-[#1a73e8]">{item.title}</p>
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
          <Card className="bg-white shadow-[0_18px_45px_rgba(60,64,67,0.08)]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#1a73e8]" />
                Testing readiness
              </CardTitle>
              <CardDescription>Gate checks before launching testing cycles</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#e8f0fe] via-[#e8f0fe] to-[#d2e3fc] p-5 shadow-inner">
                <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-[#1a73e8]/10 blur-3xl" />
                <div className="relative">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#1a73e8]">Summary</p>
                  <div className="mt-3 flex items-center gap-4">
                    <div className="text-5xl font-bold text-[#174ea6]">{readiness.readyToStart}</div>
                    <div className="text-sm font-medium text-console-ink">
                      tracks ready to begin <br /> once approvals finish
                    </div>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <ReadinessRow
                  title="In testing"
                  value={`${readiness.inTesting} tracks`}
                  description="Actively in 14-day cycle"
                />
                <ReadinessRow
                  title="Pending approvals"
                  value={`${readiness.pendingApprovals} testers`}
                  description="Need accept decision"
                />
                <ReadinessRow
                  title="Billing follow-ups"
                  value={`${stats.pendingPayments} gigs`}
                  description="Waiting for payment confirmation"
                />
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
    <div className="group flex flex-col gap-2 rounded-2xl border border-console-stroke bg-white px-4 py-3 transition-all duration-300 hover:border-[#1a73e8]/30 hover:bg-[#e8f0fe]/30 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-semibold text-console-ink transition-colors duration-300 group-hover:text-[#1a73e8]">{title}</p>
        <p className="text-sm text-console-muted">{description}</p>
      </div>
      <span className="text-sm font-bold text-[#174ea6] transition-transform duration-300 group-hover:scale-105">{value}</span>
    </div>
  );
}