'use client';

import { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { useRouter } from 'next/navigation';
import { ArrowDownRight, ArrowUpRight, CreditCard, RefreshCw } from 'lucide-react';

import { ConsoleShell } from '@/components/layout/console-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/components/auth-provider';
import { getGigsByOwner } from '@/lib/firestore';

export default function PaymentHistoryPage() {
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

  const getAmount = (gig: any) => gig.gigAmount ?? gig.amount ?? 0;
  const getPaymentStatus = (gig: any) => gig.paymentStatus || 'pending';
  const getTitle = (gig: any) => gig.gigName || gig.title || 'Untitled Gig';
  const getCreatedDate = (gig: any) => gig.createdDate || gig.createdAt || new Date().toISOString();

  const summary = useMemo(() => {
    const paid = gigs.filter(g => getPaymentStatus(g) === 'paid');
    const pending = gigs.filter(g => getPaymentStatus(g) === 'pending');
    const refunded = gigs.filter(g => getPaymentStatus(g) === 'refunded');

    const sum = (items: any[]) => items.reduce((total, gig) => total + getAmount(gig), 0);

    return {
      paidTotal: sum(paid),
      pendingTotal: sum(pending),
      refundedTotal: sum(refunded),
      paidCount: paid.length,
      pendingCount: pending.length,
      refundedCount: refunded.length,
    };
  }, [gigs]);

  if (loading || !user || loadingGigs) {
    return (
      <ConsoleShell title="Payment history" subtitle="Dashboard">
        <div className="flex items-center justify-center p-8">
          <p className="text-console-muted">Loading payments…</p>
        </div>
      </ConsoleShell>
    );
  }

  return (
    <ConsoleShell title="Payment history" subtitle="Dashboard · Payment history">
      <div className="space-y-6">
        <Card className="border-none bg-transparent shadow-none">
          <CardHeader className="px-0">
            <CardTitle className="text-xl font-semibold text-console-ink">Owner payouts</CardTitle>
            <CardDescription>
              Track how each gig translated into payouts, pending charges and refunds.
            </CardDescription>
          </CardHeader>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryTile
            label="Paid out"
            value={summary.paidTotal}
            count={summary.paidCount}
            tone="success"
          />
          <SummaryTile
            label="Pending"
            value={summary.pendingTotal}
            count={summary.pendingCount}
            tone="warning"
          />
          <SummaryTile
            label="Refunded"
            value={summary.refundedTotal}
            count={summary.refundedCount}
            tone="neutral"
          />
        </div>

        <Card className="rounded-3xl border border-console-stroke bg-white shadow-[0_18px_45px_rgba(60,64,67,0.08)]">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base font-semibold text-console-ink">Payment ledger</CardTitle>
              <CardDescription>
                One row per gig · amounts in your workspace currency.
              </CardDescription>
            </div>
            <Button
              size="icon"
              variant="outline"
              disabled={loadingGigs}
              onClick={() => router.refresh()}
              title="Refresh payments"
            >
              <RefreshCw className={`h-4 w-4 ${loadingGigs ? 'animate-spin' : ''}`} />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {gigs.length === 0 ? (
              <div className="p-8 text-center text-sm text-console-muted">
                No gigs yet. Once you create and pay for a gig, it will appear here.
              </div>
            ) : (
              <div className="divide-y divide-console-stroke/70">
                {gigs
                  .slice()
                  .sort(
                    (a, b) =>
                      new Date(getCreatedDate(b)).getTime() - new Date(getCreatedDate(a)).getTime()
                  )
                  .map(gig => {
                    const status = getPaymentStatus(gig);
                    const amount = getAmount(gig);

                    return (
                      <div
                        key={gig.id || gig.firestoreId}
                        className="grid gap-4 px-5 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <CreditCard className="h-4 w-4 text-console-muted" />
                            <p className="truncate text-sm font-semibold text-console-ink">
                              {getTitle(gig)}
                            </p>
                          </div>
                          <p className="text-xs text-console-muted">
                            Created {format(new Date(getCreatedDate(gig)), 'MMM dd, yyyy')}
                          </p>
                          <p className="text-[11px] font-medium text-[#1a73e8]">
                            Gig ID · {gig.gigId || gig.id || 'unlinked'}
                          </p>
                        </div>

                        <div className="flex flex-col justify-center text-sm">
                          <span className="font-semibold text-console-ink">
                            ₹{amount.toLocaleString()}
                          </span>
                          <span className="text-xs text-console-muted">
                            Base payout for this testing cycle
                          </span>
                        </div>

                        <div className="flex flex-col items-start gap-1 text-xs sm:items-end">
                          <Badge
                            variant={
                              status === 'paid'
                                ? 'success'
                                : status === 'refunded'
                                ? 'neutral'
                                : 'warning'
                            }
                            className="gap-1"
                          >
                            {status === 'paid' && <ArrowUpRight className="h-3 w-3" />}
                            {status === 'refunded' && <ArrowDownRight className="h-3 w-3" />}
                            {status === 'pending' && (
                              <span className="h-2 w-2 rounded-full bg-amber-500" />
                            )}
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </Badge>
                          <span className="text-[11px] text-console-muted">
                            Status synced from billing simulation
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </ConsoleShell>
  );
}

type SummaryTone = 'success' | 'warning' | 'neutral';

type SummaryTileProps = {
  label: string;
  value: number;
  count: number;
  tone: SummaryTone;
};

function SummaryTile({ label, value, count, tone }: SummaryTileProps) {
  const toneClasses: Record<SummaryTone, string> = {
    success: 'bg-emerald-50 text-emerald-900',
    warning: 'bg-amber-50 text-amber-900',
    neutral: 'bg-slate-50 text-slate-900',
  };

  return (
    <div className="rounded-3xl border border-console-stroke bg-white p-4 shadow-[0_10px_30px_rgba(60,64,67,0.06)]">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-console-muted">
        {label}
      </p>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-2xl font-semibold text-console-ink">
          ₹{value.toLocaleString()}
        </span>
        <span className="text-xs text-console-muted">
          {count} gig{count === 1 ? '' : 's'}
        </span>
      </div>
      <div className={`mt-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] ${toneClasses[tone]}`}>
        <CreditCard className="h-3 w-3" />
        Workspace billing signal
      </div>
    </div>
  );
}



