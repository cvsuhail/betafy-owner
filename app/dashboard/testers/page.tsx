'use client';

import { useEffect, useMemo, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Flag, MapPin, Shield, Smartphone, Star, Users } from 'lucide-react';

import { ConsoleShell } from '@/components/layout/console-shell';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/components/auth-provider';
import { getGigsByOwner } from '@/lib/firestore';

type CheatingFlags = {
  multiAccount?: boolean;
  multipleDevices?: boolean;
  emulator?: boolean;
  vpnDetected?: boolean;
  spoofingDetected?: boolean;
  installedRecently?: boolean;
};

type TesterLike = {
  testerId: string;
  status?: string;
  lastUsedAt?: string;
  totalUsageDuration?: number;
  continuousDays?: number;
  missedDays?: number;
  testCompletion?: number;
  cheatingFlags?: CheatingFlags;
  geoLocation?: {
    country?: string;
    city?: string;
  };
  testerDetails?: {
    name?: string;
    email?: string;
    rating?: number;
  };
};

export default function TestersPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [testers, setTesters] = useState<TesterLike[]>([]);
  const [loadingTesters, setLoadingTesters] = useState(true);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push('/login');
      return;
    }

    const load = async () => {
      try {
        setLoadingTesters(true);
        const gigs = await getGigsByOwner(user.uid);
        const collected: TesterLike[] = [];

        (gigs || []).forEach((gig: any) => {
          const gigTestersRaw = gig.testers;
          let gigTesters: any[] = [];
          if (Array.isArray(gigTestersRaw)) {
            gigTesters = gigTestersRaw;
          } else if (gigTestersRaw && typeof gigTestersRaw === 'object') {
            gigTesters = Object.values(gigTestersRaw);
          }
          gigTesters.forEach((t: any) => {
            if (!t?.testerId) return;
            collected.push(t as TesterLike);
          });
        });

        setTesters(collected);
      } finally {
        setLoadingTesters(false);
      }
    };

    load();
  }, [router, user, loading]);

  const rankedTesters = useMemo(() => {
    if (!testers.length) return [];
    return testers
      .slice()
      .map(t => ({
        ...t,
        rating: t.testerDetails?.rating ?? 0,
        completion: typeof t.testCompletion === 'number' ? t.testCompletion : 0,
      }))
      .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.completion || 0) - (a.completion || 0))
      .map((t, index) => ({ ...t, rank: index + 1 }));
  }, [testers]);

  const flaggedCount = rankedTesters.filter(t =>
    hasAnyFlag(t.cheatingFlags)
  ).length;

  if (loading || !user || loadingTesters) {
    return (
      <ConsoleShell title="Testers" subtitle="Dashboard">
        <div className="flex items-center justify-center p-8">
          <p className="text-console-muted">Loading tester signals…</p>
        </div>
      </ConsoleShell>
    );
  }

  return (
    <ConsoleShell title="Testers" subtitle="Dashboard · Testers">
      <div className="space-y-6">
        <Card className="border-none bg-transparent shadow-none">
          <CardHeader className="px-0">
            <CardTitle className="text-xl font-semibold text-console-ink">
              Ranking & cheating signals
            </CardTitle>
            <CardDescription>
              See your most reliable testers, their streaks and any behaviour that looks suspicious.
            </CardDescription>
          </CardHeader>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryPill
            icon={Users}
            label="Total testers"
            primary={rankedTesters.length.toString()}
            secondary="Across all gigs"
          />
          <SummaryPill
            icon={Star}
            label="Top reliability"
            primary={
              rankedTesters.length
                ? `${(rankedTesters[0].testerDetails?.rating ?? 0).toFixed(1)}/5`
                : '—'
            }
            secondary={rankedTesters[0]?.testerDetails?.name ?? 'No data'}
          />
          <SummaryPill
            icon={Flag}
            label="Cheating flags"
            primary={flaggedCount.toString()}
            secondary="Testers to review"
            tone={flaggedCount > 0 ? 'alert' : 'ok'}
          />
        </div>

        {rankedTesters.length === 0 ? (
          <Card className="rounded-3xl border border-dashed border-console-stroke bg-white p-8 text-center">
            <p className="text-base font-semibold text-console-ink">No testers yet</p>
            <p className="mt-1 text-sm text-console-muted">
              As soon as testers join your gigs, they will appear here with reliability and cheating
              insights.
            </p>
          </Card>
        ) : (
          <Card className="rounded-3xl border border-console-stroke bg-white shadow-[0_18px_45px_rgba(60,64,67,0.08)]">
            <CardHeader className="border-b border-console-stroke/70 pb-4">
              <CardTitle className="text-base font-semibold text-console-ink">Tester table</CardTitle>
              <CardDescription>Sorted by rating, then completion.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="hidden md:grid md:grid-cols-[80px_minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1.2fr)] md:gap-4 md:px-5 md:py-3 md:text-xs md:font-semibold md:uppercase md:tracking-[0.16em] md:text-console-muted">
                <span>Rank</span>
                <span>Tester</span>
                <span>Usage & progress</span>
                <span>Cheating signals</span>
              </div>
              <div className="divide-y divide-console-stroke/70">
                {rankedTesters.map(tester => (
                  <div
                    key={tester.testerId}
                    className="grid gap-4 px-4 py-4 md:grid-cols-[80px_minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1.2fr)] md:px-5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e8f0fe] text-xs font-semibold text-[#1a73e8]">
                        #{(tester as any).rank}
                      </div>
                      <div className="hidden text-xs text-console-muted md:block">
                        <p className="font-semibold text-console-ink">Rank</p>
                        <p>Across all gigs</p>
                      </div>
                    </div>

                    <div className="space-y-1 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-console-ink">
                          {tester.testerDetails?.name || tester.testerId}
                        </span>
                        {typeof tester.testerDetails?.rating === 'number' && (
                          <Badge variant="secondary" className="gap-1">
                            <Star className="h-3 w-3 fill-current" />
                            {tester.testerDetails.rating.toFixed(1)}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-console-muted">
                        {tester.testerDetails?.email ?? 'Email hidden'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-console-muted">
                        {tester.geoLocation?.city || tester.geoLocation?.country ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {tester.geoLocation?.city && `${tester.geoLocation.city},`}{' '}
                            {tester.geoLocation?.country}
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1">
                          <Smartphone className="h-3 w-3" />
                          {tester.status ?? 'active'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs text-console-muted">
                      <div className="flex flex-wrap items-center gap-3">
                        <span>
                          Streak{' '}
                          <span className="font-semibold text-console-ink">
                            {tester.continuousDays ?? 0} days
                          </span>
                        </span>
                        {typeof tester.missedDays === 'number' && tester.missedDays > 0 && (
                          <Badge variant="outline" className="gap-1 border-amber-300 text-amber-700">
                            <AlertTriangle className="h-3 w-3" />
                            {tester.missedDays} missed
                          </Badge>
                        )}
                      </div>
                      <p>
                        Completion{' '}
                        <span className="font-semibold text-console-ink">
                          {((tester.testCompletion ?? 0) * 100).toFixed(0)}%
                        </span>
                      </p>
                      {tester.lastUsedAt && (
                        <p>
                          Last seen{' '}
                          {formatDistanceToNow(new Date(tester.lastUsedAt), {
                            addSuffix: true,
                          })}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1 text-xs">
                      {renderCheatingFlags(tester.cheatingFlags)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </ConsoleShell>
  );
}

type SummaryPillProps = {
  icon: typeof Users;
  label: string;
  primary: string;
  secondary: string;
  tone?: 'default' | 'alert' | 'ok';
};

function SummaryPill({ icon: Icon, label, primary, secondary, tone = 'default' }: SummaryPillProps) {
  const toneClass =
    tone === 'alert'
      ? 'border-red-200 bg-red-50'
      : tone === 'ok'
      ? 'border-emerald-200 bg-emerald-50'
      : 'border-console-stroke bg-white';

  return (
    <div className={`flex items-center gap-3 rounded-3xl border p-4 shadow-[0_10px_28px_rgba(60,64,67,0.06)] ${toneClass}`}>
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-console-tint">
        <Icon className="h-5 w-5 text-[#1a73e8]" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-console-muted">
          {label}
        </p>
        <p className="truncate text-base font-semibold text-console-ink">{primary}</p>
        <p className="truncate text-xs text-console-muted">{secondary}</p>
      </div>
    </div>
  );
}

function hasAnyFlag(flags?: CheatingFlags): boolean {
  if (!flags) return false;
  return Object.values(flags).some(Boolean);
}

function renderCheatingFlags(flags?: CheatingFlags) {
  if (!flags || !hasAnyFlag(flags)) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-[11px] text-emerald-800">
        <Shield className="h-3 w-3" />
        No suspicious behaviour detected
      </div>
    );
  }

  const activeFlags = Object.entries(flags).filter(([, value]) => value);

  return (
    <div className="space-y-1">
      {activeFlags.map(([key]) => (
        <div
          key={key}
          className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-[11px] text-red-800"
        >
          <Flag className="h-3 w-3" />
          {formatFlagLabel(key)}
        </div>
      ))}
    </div>
  );
}

function formatFlagLabel(key: string): string {
  switch (key) {
    case 'multiAccount':
      return 'Multiple accounts on device';
    case 'multipleDevices':
      return 'Multiple devices linked';
    case 'emulator':
      return 'Emulator detected';
    case 'vpnDetected':
      return 'VPN / proxy detected';
    case 'spoofingDetected':
      return 'Location / device spoofing';
    case 'installedRecently':
      return 'Installed app too recently';
    default:
      return key;
  }
}



