'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { useRouter } from 'next/navigation';
import { Activity, Clock, ShieldCheck, Users } from 'lucide-react';

import { ConsoleShell } from '@/components/layout/console-shell';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/components/auth-provider';
import { getGigsByOwner } from '@/lib/firestore';

export default function GigHistoryPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [gigs, setGigs] = useState<any[]>([]);
  const [loadingGigs, setLoadingGigs] = useState(true);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push('/login');
      return;
    }

    const load = async () => {
      try {
        setLoadingGigs(true);
        const ownerGigs = await getGigsByOwner(user.uid);
        setGigs(ownerGigs || []);
      } finally {
        setLoadingGigs(false);
      }
    };

    load();
  }, [router, user, loading]);

  const getGigStatus = (gig: any) => gig.gigStatus || gig.status || 'draft';
  const getGigTitle = (gig: any) => gig.gigName || gig.title || 'Untitled Gig';
  const getCreatedDate = (gig: any) => gig.createdDate || gig.createdAt || new Date().toISOString();
  const getEndDate = (gig: any) => gig.endDate || gig.endsAt || null;
  const getCurrentTesters = (gig: any) => gig.assignedTestersCount || gig.currentTesters || 0;
  const getRequiredTesters = (gig: any) => gig.requiredTestersNumber || gig.requiredTesters || 0;
  const getPaymentStatus = (gig: any) => gig.paymentStatus || 'pending';
  const getGigProgress = (gig: any) =>
    typeof gig.gigProgress === 'number' ? gig.gigProgress : typeof gig.progress === 'number' ? gig.progress : 0;

  const STATUS_TONE: Record<
    string,
    { label: string; variant: React.ComponentProps<typeof Badge>['variant']; tone: string }
  > = {
    draft: { label: 'Draft', variant: 'outline', tone: 'Drafted, waiting for payment' },
    inactive: { label: 'Inactive', variant: 'outline', tone: 'Paused or archived' },
    active: { label: 'Recruiting', variant: 'secondary', tone: 'Open for testers' },
    running: { label: 'Running', variant: 'success', tone: 'In-flight cycle' },
    testing_started: { label: 'Testing', variant: 'success', tone: 'In-flight cycle' },
    ready_to_test: { label: 'Ready to test', variant: 'warning', tone: 'All testers joined' },
    completed: { label: 'Completed', variant: 'neutral', tone: 'Testing finished' },
    cancelled: { label: 'Cancelled', variant: 'outline', tone: 'Stopped early' },
  };

  if (loading || !user || loadingGigs) {
    return (
      <ConsoleShell title="Gig history" subtitle="Dashboard">
        <div className="flex items-center justify-center p-8">
          <p className="text-console-muted">Loading gig history…</p>
        </div>
      </ConsoleShell>
    );
  }

  return (
    <ConsoleShell title="Gig history" subtitle="Dashboard · Gig history">
      <div className="space-y-6">
        <Card className="border-none bg-transparent shadow-none">
          <CardHeader className="px-0">
            <CardTitle className="text-xl font-semibold text-console-ink">All tracks</CardTitle>
            <CardDescription>
              Every gig you&apos;ve created, with status, tester fill and payment state.
            </CardDescription>
          </CardHeader>
        </Card>

        {gigs.length === 0 ? (
          <Card className="rounded-3xl border border-dashed border-console-stroke bg-white p-8 text-center">
            <p className="text-base font-semibold text-console-ink">No gigs yet</p>
            <p className="mt-1 text-sm text-console-muted">
              Once you launch a gig, its history will appear here with progress and payment details.
            </p>
          </Card>
        ) : (
          <Card className="rounded-3xl border border-console-stroke bg-white shadow-[0_18px_45px_rgba(60,64,67,0.08)]">
            <CardHeader className="border-b border-console-stroke/70 pb-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-base font-semibold text-console-ink">Gig overview</CardTitle>
                  <CardDescription>
                    {gigs.length} gig{gigs.length === 1 ? '' : 's'} · sorted by most recent first
                  </CardDescription>
                </div>
                <Badge variant="outline" className="gap-1 text-xs">
                  <Activity className="h-3 w-3" />
                  Lifetime history
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-console-stroke/70">
                {gigs
                  .slice()
                  .sort(
                    (a, b) =>
                      new Date(getCreatedDate(b)).getTime() - new Date(getCreatedDate(a)).getTime()
                  )
                  .map(gig => {
                    const statusKey = getGigStatus(gig);
                    const statusMeta =
                      STATUS_TONE[statusKey] ?? STATUS_TONE.draft;
                    const progress = getGigProgress(gig);

                    return (
                      <div
                        key={gig.id || gig.firestoreId}
                        className="grid gap-4 px-5 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1.2fr)]"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-console-ink">
                              {getGigTitle(gig)}
                            </p>
                            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                          </div>
                          <p className="text-xs text-console-muted">{statusMeta.tone}</p>
                          <p className="text-[11px] font-medium text-[#1a73e8]">
                            Gig ID · {gig.gigId || gig.id || 'unlinked'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-console-muted">
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4" />
                            {getCurrentTesters(gig)}/{getRequiredTesters(gig)} testers
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            {getEndDate(gig)
                              ? `${format(new Date(getCreatedDate(gig)), 'MMM dd')}–${format(
                                  new Date(getEndDate(gig)),
                                  'MMM dd'
                                )}`
                              : `Created ${format(new Date(getCreatedDate(gig)), 'MMM dd, yyyy')}`}
                          </div>
                          <div className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4" />
                            {(progress * 100).toFixed(0)}% cycle progress
                          </div>
                        </div>

                        <div className="flex flex-col items-start gap-1 text-xs sm:items-end">
                          <span className="rounded-full bg-console-tint px-3 py-1 font-medium text-console-ink">
                            Payment {getPaymentStatus(gig)}
                          </span>
                          <span className="text-[11px] text-console-muted">
                            Last updated{' '}
                            {format(
                              new Date(gig.updatedDate || gig.updatedAt || getCreatedDate(gig)),
                              'MMM dd, yyyy'
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </ConsoleShell>
  );
}



