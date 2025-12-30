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

        <Card className="rounded-3xl border border-console-stroke dark:border-[#1e293b] bg-white dark:bg-[#0f172a] shadow-[0_18px_45px_rgba(60,64,67,0.08)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.4)]">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base font-semibold text-console-ink dark:text-[#f1f5f9]">Payment ledger</CardTitle>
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
              <div className="divide-y divide-console-stroke/50 dark:divide-[#1e293b]/50">
                {gigs
                  .slice()
                  .sort(
                    (a, b) =>
                      new Date(getCreatedDate(b)).getTime() - new Date(getCreatedDate(a)).getTime()
                  )
                  .map((gig, index) => {
                    const status = getPaymentStatus(gig);
                    const amount = getAmount(gig);

                    return (
                      <div
                        key={gig.id || gig.firestoreId}
                        className="group grid gap-4 bg-white dark:bg-[#0f172a] px-5 py-5 transition-all duration-300 hover:bg-[#e8f0fe]/30 dark:hover:bg-[#1e3a5f]/30 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e8f0fe] dark:bg-[#1e3a5f] text-[#1a73e8] dark:text-[#8ab4f8] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                              <CreditCard className="h-4 w-4" />
                            </div>
                            <p className="truncate text-base font-bold text-console-ink dark:text-[#f1f5f9] transition-colors duration-300 group-hover:text-[#1a73e8] dark:group-hover:text-[#8ab4f8]">
                              {getTitle(gig)}
                            </p>
                          </div>
                          <p className="text-xs font-medium text-console-muted">
                            Created {format(new Date(getCreatedDate(gig)), 'MMM dd, yyyy')}
                          </p>
                          <p className="text-[11px] font-semibold text-[#1a73e8] dark:text-[#8ab4f8]">
                            Gig ID · {gig.gigId || gig.id || 'unlinked'}
                          </p>
                        </div>

                        <div className="flex flex-col justify-center">
                          <span className="text-2xl font-bold text-console-ink dark:text-[#f1f5f9] transition-transform duration-300 group-hover:scale-105">
                            ₹{amount.toLocaleString()}
                          </span>
                          <span className="mt-1 text-xs font-medium text-console-muted">
                            Base payout for this testing cycle
                          </span>
                        </div>

                        <div className="flex flex-col items-start gap-2 text-xs sm:items-end">
                          <Badge
                            variant={
                              status === 'paid'
                                ? 'success'
                                : status === 'refunded'
                                ? 'neutral'
                                : 'warning'
                            }
                            className="gap-1.5 rounded-full px-3 py-1.5 font-semibold transition-transform duration-300 group-hover:scale-105"
                          >
                            {status === 'paid' && <ArrowUpRight className="h-3.5 w-3.5" />}
                            {status === 'refunded' && <ArrowDownRight className="h-3.5 w-3.5" />}
                            {status === 'pending' && (
                              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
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
  const toneClasses: Record<SummaryTone, { bg: string; text: string; border: string; iconBg: string }> = {
    success: { 
      bg: 'bg-gradient-to-br from-emerald-50 to-emerald-100', 
      text: 'text-emerald-900', 
      border: 'border-emerald-200',
      iconBg: 'bg-emerald-500'
    },
    warning: { 
      bg: 'bg-gradient-to-br from-amber-50 to-amber-100', 
      text: 'text-amber-900', 
      border: 'border-amber-200',
      iconBg: 'bg-amber-500'
    },
    neutral: { 
      bg: 'bg-gradient-to-br from-slate-50 to-slate-100', 
      text: 'text-slate-900', 
      border: 'border-slate-200',
      iconBg: 'bg-slate-500'
    },
  };

  const config = toneClasses[tone];

  return (
    <div className={`group relative overflow-hidden rounded-3xl border-2 ${config.border} ${config.bg} dark:border-opacity-50 dark:bg-opacity-20 p-5 shadow-[0_10px_30px_rgba(60,64,67,0.08)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.4)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_15px_40px_rgba(60,64,67,0.12)] dark:hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)]`}>
      <div className="absolute right-0 top-0 h-24 w-24 rounded-full opacity-20 blur-2xl" style={{ backgroundColor: config.iconBg }} />
      <div className="relative">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-console-muted">
            {label}
          </p>
          <div className={`flex h-10 w-10 items-center justify-center rounded-full ${config.iconBg} text-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6`}>
            <CreditCard className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-4 flex items-baseline gap-2">
          <span className={`text-3xl font-bold ${config.text} dark:text-opacity-90 transition-transform duration-300 group-hover:scale-105`}>
            ₹{value.toLocaleString()}
          </span>
          <span className="text-xs font-medium text-console-muted">
            {count} gig{count === 1 ? '' : 's'}
          </span>
        </div>
        <div className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold ${config.text} dark:text-opacity-90 bg-white/60 dark:bg-[#0f172a]/60 backdrop-blur-sm`}>
          <CreditCard className="h-3 w-3" />
          Workspace billing signal
        </div>
      </div>
    </div>
  );
}




