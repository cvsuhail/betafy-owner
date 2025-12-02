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

  const stats = {
    total: gigs.length,
    active: gigs.filter(g => {
      const status = getGigStatus(g);
      return ['active', 'ready_to_test', 'testing_started', 'running'].includes(status);
    }).length,
    completed: gigs.filter(g => getGigStatus(g) === 'completed').length,
    totalTesters: gigs.reduce((sum, g) => sum + getCurrentTesters(g), 0),
    pendingPayments: gigs.filter(g => getPaymentStatus(g) === 'pending').length,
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

  const metricCards = [
    {
      label: 'Active tracks',
      value: stats.active,
      delta: '+1 this week',
      description: 'Recruiting & testing',
      icon: ShieldCheck,
      badge: 'secondary' as const,
    },
    {
      label: 'Testers engaged',
      value: stats.totalTesters,
      delta: '12 seats remaining',
      description: 'Across all gigs',
      icon: Users,
      badge: 'outline' as const,
    },
    {
      label: 'Pending actions',
      value: readiness.pendingApprovals,
      delta: `${stats.pendingPayments} billing`,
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
            {metricCards.map(metric => (
              <div
                key={metric.label}
                className="rounded-3xl border border-console-stroke bg-white p-5 shadow-[0_15px_40px_rgba(60,64,67,0.08)]"
              >
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-console-muted">
                  {metric.label}
                  <metric.icon className="h-4 w-4 text-console-muted" />
                </div>
                <div className="mt-4 flex items-baseline gap-3">
                  <span className="text-3xl font-semibold text-[#174ea6]">{metric.value}</span>
                  <Badge variant={metric.badge}>{metric.delta}</Badge>
                </div>
                <p className="mt-2 text-sm text-console-muted">{metric.description}</p>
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

              {gigs.map(gig => {
                const status = getGigStatus(gig);
                const meta = STATUS_META[status] || STATUS_META['draft'];
                const gigId = getGigId(gig);
                const progress = gig.gigProgress !== undefined ? Math.round(gig.gigProgress * 14) : gig.currentDay;
                
                return (
                  <Link
                    key={gigId}
                    href={`/gigs/${gigId}`}
                    className="flex flex-col gap-4 rounded-3xl border border-console-stroke bg-white p-5 shadow-[0_10px_30px_rgba(32,33,36,0.08)] transition hover:-translate-y-0.5"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-lg font-semibold text-console-ink">{getGigTitle(gig)}</p>
                      <Badge variant={meta.badge}>{meta.label}</Badge>
                      <span className="text-sm text-console-muted">{meta.description}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-6 text-sm text-console-muted">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        {getCurrentTesters(gig)}/{getRequiredTesters(gig)} testers
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        {progress ? `Day ${progress}/14` : 'Waiting to start'}
                      </div>
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4" />
                        Payment {getPaymentStatus(gig) === 'paid' || getPaymentStatus(gig) === 'completed' ? 'cleared' : 'pending'}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-sm text-console-muted">
                      <div>
                        <p className="font-medium text-console-ink">{getTechStack(gig)}</p>
                        <p>Created {format(new Date(getCreatedDate(gig)), 'MMM dd, yyyy')}</p>
                      </div>
                      <div className="inline-flex items-center text-[#1a73e8]">
                        View details <ArrowRight className="ml-2 h-4 w-4" />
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
                <div className="rounded-2xl border border-dashed border-console-stroke bg-white p-8 text-center">
                  <p className="text-sm text-console-muted">No recent activity</p>
                </div>
              ) : (
                activityFeed.map(item => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2 rounded-2xl border border-console-stroke px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-console-ink">{item.title}</p>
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
          <Card className="bg-white">
            <CardHeader>
              <CardTitle>Testing readiness</CardTitle>
              <CardDescription>Gate checks before launching testing cycles</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="rounded-2xl bg-console-tint p-4">
                <p className="text-sm font-semibold text-console-muted uppercase">Summary</p>
                <div className="mt-3 flex items-center gap-4">
                  <div className="text-4xl font-semibold text-[#174ea6]">{readiness.readyToStart}</div>
                  <div className="text-sm text-console-muted">
                    tracks ready to begin <br /> once approvals finish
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
    <div className="flex flex-col gap-2 rounded-2xl border border-console-stroke px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-semibold text-console-ink">{title}</p>
        <p className="text-sm text-console-muted">{description}</p>
      </div>
      <span className="text-sm font-semibold text-[#174ea6]">{value}</span>
    </div>
  );
}