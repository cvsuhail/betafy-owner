'use client';

import { useState, useEffect, ComponentProps } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { format, formatDistanceToNow } from 'date-fns';
import { Activity, AlertTriangle, ArrowRight, Clock, Settings, ShieldCheck, Users } from 'lucide-react';

import { ConsoleShell } from '@/components/layout/console-shell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { loadGigs, Gig } from '@/lib/data';
import { useAuth } from '@/components/auth-provider';

const STATUS_META: Record<Gig['status'], { label: string; badge: ComponentProps<typeof Badge>['variant']; description: string }> = {
  inactive: { label: 'Inactive', badge: 'outline', description: 'Drafted, waiting for payment' },
  active: { label: 'Recruiting', badge: 'secondary', description: 'Open for testers' },
  ready_to_test: { label: 'Ready to Test', badge: 'warning', description: 'All testers joined' },
  testing_started: { label: 'Testing', badge: 'success', description: 'In flight (14-day cycle)' },
  completed: { label: 'Completed', badge: 'neutral', description: 'Testing finished' },
};

export default function DashboardPage() {
  const router = useRouter();
  const [gigs, setGigs] = useState<Gig[]>([]);
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) {
      return;
    }
    if (!user) {
      router.push('/login');
      return;
    }
    setGigs(loadGigs());
  }, [router, user, loading]);

  const stats = {
    total: gigs.length,
    active: gigs.filter(g => ['active', 'ready_to_test', 'testing_started'].includes(g.status)).length,
    completed: gigs.filter(g => g.status === 'completed').length,
    totalTesters: gigs.reduce((sum, g) => sum + g.currentTesters, 0),
    pendingPayments: gigs.filter(g => g.paymentStatus === 'pending').length,
  };

  const readiness = {
    readyToStart: gigs.filter(g => g.status === 'ready_to_test').length,
    inTesting: gigs.filter(g => g.status === 'testing_started').length,
    pendingApprovals: gigs.reduce((sum, g) => sum + g.testers.filter(t => t.status === 'pending').length, 0),
  };

  const activityFeed = gigs
    .map(gig => ({
      id: gig.id,
      title: gig.title,
      status: STATUS_META[gig.status].label,
      testers: `${gig.currentTesters}/${gig.requiredTesters} testers`,
      timestamp: formatDistanceToNow(new Date(gig.createdAt), { addSuffix: true }),
    }))
    .slice(0, 4);

  if (loading || !user) {
    return null;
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
              {gigs.length === 0 && (
                <div className="rounded-2xl border border-dashed border-console-stroke bg-white p-8 text-center">
                  <p className="text-base font-semibold text-console-ink">No gigs yet</p>
                  <p className="text-sm text-console-muted">
                    Start a new test track to see release readiness metrics.
                  </p>
                </div>
              )}

              {gigs.map(gig => {
                const meta = STATUS_META[gig.status];
                return (
                  <Link
                    key={gig.id}
                    href={`/gigs/${gig.id}`}
                    className="flex flex-col gap-4 rounded-3xl border border-console-stroke bg-white p-5 shadow-[0_10px_30px_rgba(32,33,36,0.08)] transition hover:-translate-y-0.5"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-lg font-semibold text-console-ink">{gig.title}</p>
                      <Badge variant={meta.badge}>{meta.label}</Badge>
                      <span className="text-sm text-console-muted">{meta.description}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-6 text-sm text-console-muted">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        {gig.currentTesters}/{gig.requiredTesters} testers
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        {gig.currentDay ? `Day ${gig.currentDay}/14` : 'Waiting to start'}
                      </div>
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4" />
                        Payment {gig.paymentStatus === 'completed' ? 'cleared' : 'pending'}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-sm text-console-muted">
                      <div>
                        <p className="font-medium text-console-ink">{gig.techStack.join(' • ')}</p>
                        <p>Created {format(new Date(gig.createdAt), 'MMM dd, yyyy')}</p>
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
              {activityFeed.map(item => (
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
              ))}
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

          <Card>
            <CardHeader>
              <CardTitle>Action center</CardTitle>
              <CardDescription>Resolve blockers before launch</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ActionBanner
                icon={Activity}
                title="Review tester health"
                description="Ensure all invited testers have opened the app before starting the cycle."
                cta="Open tester panel"
                href="/gigs/create"
              />
              <ActionBanner
                icon={AlertTriangle}
                title="Complete pending payments"
                description="2 gigs are still waiting for payment confirmation."
                tone="warning"
                cta="Go to billing"
                href="/gigs/create?view=billing"
              />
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

type ActionBannerProps = {
  icon: typeof Activity;
  title: string;
  description: string;
  cta: string;
  href: string;
  tone?: 'default' | 'warning';
};

function ActionBanner({ icon: Icon, title, description, cta, href, tone = 'default' }: ActionBannerProps) {
  const toneClasses =
    tone === 'warning'
      ? 'bg-[#fef7e0] border-[#fdd663]'
      : 'bg-console-tint border-console-stroke';

  return (
    <div className={`rounded-3xl border p-4 ${toneClasses}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-white p-3 shadow-sm">
            <Icon className="h-5 w-5 text-[#1a73e8]" />
          </div>
          <div>
            <p className="text-base font-semibold text-console-ink">{title}</p>
            <p className="text-sm text-console-muted">{description}</p>
          </div>
        </div>
        <Button variant="ghost" asChild className="w-full px-0 text-[#1a73e8] hover:bg-transparent sm:w-auto sm:text-right">
          <Link href={href} className="inline-flex items-center justify-center gap-2">
            {cta}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

