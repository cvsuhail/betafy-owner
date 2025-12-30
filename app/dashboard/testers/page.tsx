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
          <Card className="rounded-3xl border border-dashed border-console-stroke dark:border-[#334155] bg-white dark:bg-[#0f172a] p-8 text-center">
            <p className="text-base font-semibold text-console-ink dark:text-[#f1f5f9]">No testers yet</p>
            <p className="mt-1 text-sm text-console-muted">
              As soon as testers join your gigs, they will appear here with reliability and cheating
              insights.
            </p>
          </Card>
        ) : (
          <Card className="rounded-3xl border border-console-stroke dark:border-[#1e293b] bg-white dark:bg-[#0f172a] shadow-[0_18px_45px_rgba(60,64,67,0.08)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.4)]">
            <CardHeader className="border-b border-console-stroke/70 dark:border-[#1e293b]/70 pb-4">
              <CardTitle className="text-base font-semibold text-console-ink dark:text-[#f1f5f9]">Tester table</CardTitle>
              <CardDescription>Sorted by rating, then completion.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="hidden md:grid md:grid-cols-[80px_minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1.2fr)] md:gap-4 md:px-5 md:py-3 md:text-xs md:font-semibold md:uppercase md:tracking-[0.16em] md:text-console-muted">
                <span>Rank</span>
                <span>Tester</span>
                <span>Usage & progress</span>
                <span>Cheating signals</span>
              </div>
              <div className="divide-y divide-console-stroke/50 dark:divide-[#1e293b]/50">
                {rankedTesters.map((tester, index) => (
                  <div
                    key={tester.testerId}
                    className="group grid gap-4 bg-white dark:bg-[#0f172a] px-4 py-5 transition-all duration-300 hover:bg-[#e8f0fe]/30 dark:hover:bg-[#1e3a5f]/30 md:grid-cols-[80px_minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1.2fr)] md:px-5"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#e8f0fe] to-[#d2e3fc] dark:from-[#1e3a5f] dark:to-[#1e4a7e] text-sm font-bold text-[#1a73e8] dark:text-[#8ab4f8] shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                        #{(tester as any).rank}
                        <div className="absolute inset-0 rounded-full bg-[#1a73e8]/10 dark:bg-[#8ab4f8]/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                      </div>
                      <div className="hidden text-xs text-console-muted md:block">
                        <p className="font-semibold text-console-ink dark:text-[#f1f5f9]">Rank</p>
                        <p>Across all gigs</p>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-console-ink dark:text-[#f1f5f9] transition-colors duration-300 group-hover:text-[#1a73e8] dark:group-hover:text-[#8ab4f8]">
                          {tester.testerDetails?.name || tester.testerId}
                        </span>
                        {typeof tester.testerDetails?.rating === 'number' && (
                          <Badge variant="secondary" className="gap-1 rounded-full bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-700 text-amber-700 dark:text-amber-300 transition-transform duration-300 group-hover:scale-105">
                            <Star className="h-3 w-3 fill-amber-500" />
                            {tester.testerDetails.rating.toFixed(1)}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs font-medium text-console-muted">
                        {tester.testerDetails?.email ?? 'Email hidden'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-console-muted">
                        {tester.geoLocation?.city || tester.geoLocation?.country ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-console-tint dark:bg-[#1e293b] px-2 py-1">
                            <MapPin className="h-3 w-3" />
                            {tester.geoLocation?.city && `${tester.geoLocation.city},`}{' '}
                            {tester.geoLocation?.country}
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1 rounded-full bg-console-tint dark:bg-[#1e293b] px-2 py-1">
                          <Smartphone className="h-3 w-3" />
                          {tester.status ?? 'active'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs text-console-muted">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="rounded-full bg-[#e8f0fe] dark:bg-[#1e3a5f] px-3 py-1.5 font-medium">
                          Streak{' '}
                          <span className="font-bold text-[#1a73e8] dark:text-[#8ab4f8]">
                            {tester.continuousDays ?? 0} days
                          </span>
                        </span>
                        {typeof tester.missedDays === 'number' && tester.missedDays > 0 && (
                          <Badge variant="outline" className="gap-1 rounded-full border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 transition-transform duration-300 group-hover:scale-105">
                            <AlertTriangle className="h-3 w-3" />
                            {tester.missedDays} missed
                          </Badge>
                        )}
                      </div>
                      <div className="rounded-full bg-console-tint dark:bg-[#1e293b] px-3 py-1.5">
                        <p className="font-medium">
                          Completion{' '}
                          <span className="font-bold text-console-ink dark:text-[#f1f5f9]">
                            {((tester.testCompletion ?? 0) * 100).toFixed(0)}%
                          </span>
                        </p>
                      </div>
                      {tester.lastUsedAt && (
                        <p className="text-[11px]">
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
      ? 'border-red-300 bg-gradient-to-br from-red-50 to-red-100'
      : tone === 'ok'
      ? 'border-emerald-300 bg-gradient-to-br from-emerald-50 to-emerald-100'
      : 'border-console-stroke bg-white';

  const iconBgClass =
    tone === 'alert'
      ? 'bg-red-500'
      : tone === 'ok'
      ? 'bg-emerald-500'
      : 'bg-[#1a73e8]';

  return (
    <div className={`group relative overflow-hidden flex items-center gap-4 rounded-3xl border-2 p-5 shadow-[0_10px_28px_rgba(60,64,67,0.08)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.4)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_15px_40px_rgba(60,64,67,0.12)] dark:hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)] ${toneClass}`}>
      <div className="absolute right-0 top-0 h-20 w-20 rounded-full opacity-20 blur-2xl" style={{ backgroundColor: iconBgClass }} />
      <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white dark:bg-[#0f172a] shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
        <Icon className={`h-6 w-6 ${tone === 'alert' ? 'text-red-600 dark:text-red-400' : tone === 'ok' ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#1a73e8] dark:text-[#8ab4f8]'}`} />
      </div>
      <div className="relative min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-console-muted">
          {label}
        </p>
        <p className="mt-1 truncate text-xl font-bold text-console-ink dark:text-[#f1f5f9] transition-transform duration-300 group-hover:scale-105">{primary}</p>
        <p className="truncate text-xs font-medium text-console-muted">{secondary}</p>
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
      <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-50 to-emerald-100 dark:from-emerald-900/30 dark:to-emerald-800/30 border border-emerald-200 dark:border-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 shadow-sm">
        <Shield className="h-3.5 w-3.5" />
        No suspicious behaviour detected
      </div>
    );
  }

  const activeFlags = Object.entries(flags).filter(([, value]) => value);

  return (
    <div className="space-y-2">
      {activeFlags.map(([key]) => (
        <div
          key={key}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-red-50 to-red-100 dark:from-red-900/30 dark:to-red-800/30 border border-red-200 dark:border-red-700 px-3 py-1.5 text-[11px] font-semibold text-red-800 dark:text-red-300 shadow-sm transition-transform duration-300 hover:scale-105"
        >
          <Flag className="h-3.5 w-3.5" />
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




