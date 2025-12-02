'use client';

import { ComponentProps, ReactNode, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Calendar, Copy, CheckCircle2, Eye, Play, XCircle } from 'lucide-react';
import { format } from 'date-fns';

import { ConsoleShell } from '@/components/layout/console-shell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getGigById, updateGig } from '@/lib/firestore';

export default function GigDetailPage() {
  const router = useRouter();
  const params = useParams();
  const gigId = params.id as string;
  const [gig, setGig] = useState<any | null>(null);
  const [testerEmail, setTesterEmail] = useState('');
  const [loading, setLoading] = useState(true);

  // Helpers to support both old (local mock) and new (Firestore) gig structures
  const getGigStatus = (g: any) => g?.gigStatus || g?.status || 'draft';
  const getGigTitle = (g: any) => g?.gigName || g?.title || 'Untitled gig';
  const getGigDescription = (g: any) => g?.gigDescription || g?.description || '';
  const getCurrentTesters = (g: any) => g?.assignedTestersCount ?? g?.currentTesters ?? 0;
  const getRequiredTesters = (g: any) => g?.requiredTestersNumber ?? g?.requiredTesters ?? 0;
  const getPaymentStatus = (g: any) => g?.paymentStatus || 'pending';
  const getCreatedDate = (g: any) => g?.createdDate || g?.createdAt || new Date().toISOString();
  const getCurrentDay = (g: any): number | undefined => {
    if (typeof g?.currentDay === 'number') return g.currentDay;
    if (typeof g?.gigProgress === 'number') {
      const day = Math.round(g.gigProgress * 14);
      return day > 0 ? day : undefined;
    }
    return undefined;
  };
  const getTesters = (g: any): any[] => {
    if (!g || !g.testers) return [];
    if (Array.isArray(g.testers)) return g.testers;
    if (typeof g.testers === 'object') {
      return Object.values(g.testers);
    }
    return [];
  };

  const STATUS_META: Record<
    string,
    { variant: ComponentProps<typeof Badge>['variant']; label: string }
  > = {
    draft: { variant: 'outline', label: 'Draft' },
    inactive: { variant: 'outline', label: 'Inactive' },
    active: { variant: 'secondary', label: 'Recruiting' },
    ready_to_test: { variant: 'warning', label: 'Ready to test' },
    testing_started: { variant: 'success', label: 'Testing' },
    running: { variant: 'success', label: 'Running' },
    completed: { variant: 'neutral', label: 'Completed' },
    cancelled: { variant: 'outline', label: 'Cancelled' },
  };

  useEffect(() => {
    const load = async () => {
      try {
        const foundGig = await getGigById(gigId);
        if (!foundGig) {
          router.push('/dashboard');
          return;
        }
        setGig(foundGig);
      } catch (error) {
        console.error('Error loading gig detail:', error);
        router.push('/dashboard');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [gigId, router]);

  const handleCopyLink = () => {
    if (gig?.invitationLink) {
      navigator.clipboard.writeText(gig.invitationLink);
      alert('Invitation link copied!');
    } else {
      alert('Invitation link is not available yet.');
    }
  };

  const persistGig = async (updated: any) => {
    setGig(updated);
    try {
      await updateGig(gigId, {
        testers: updated.testers,
        assignedTestersCount: getCurrentTesters(updated),
        currentTesters: getCurrentTesters(updated),
        gigStatus: getGigStatus(updated),
        status: updated.status, // keep old field if present
      });
    } catch (error) {
      console.error('Error updating gig testers:', error);
    }
  };

  const handleAddTester = () => {
    if (!gig || !testerEmail) return;
    const currentTesters = getCurrentTesters(gig);
    const requiredTesters = getRequiredTesters(gig);

    if (currentTesters >= requiredTesters && requiredTesters > 0) {
      alert('Maximum testers reached');
      return;
    }
    const testers = getTesters(gig);
    if (testers.some((t: any) => t.email === testerEmail)) {
      alert('Tester with this email already exists');
      return;
    }

    const newTester = {
      id: `t${Date.now()}`,
      email: testerEmail,
      status: 'pending',
      appOpened: false,
      dailyUsage: [],
    };

    const updatedTesters = [...testers, newTester];
    const newCurrentTesters = updatedTesters.length;
    let newStatus = getGigStatus(gig);

    if (newCurrentTesters >= requiredTesters && newStatus === 'active') {
      newStatus = 'ready_to_test';
    }

    const updatedGig = {
      ...gig,
      testers: updatedTesters,
      currentTesters: newCurrentTesters,
      assignedTestersCount: newCurrentTesters,
      status: gig.status ?? newStatus,
      gigStatus: newStatus,
    };

    void persistGig(updatedGig);
    setTesterEmail('');
  };

  const handleAcceptTester = (testerId: string) => {
    if (!gig) return;
    const testers = getTesters(gig).map((t: any) =>
      t.id === testerId ? { ...t, status: 'accepted' as const } : t
    );
    const updatedGig = { ...gig, testers };
    void persistGig(updatedGig);
  };

  const handleMarkAppOpened = (testerId: string) => {
    if (!gig) return;
    const testers = getTesters(gig).map((t: any) =>
      t.id === testerId ? { ...t, appOpened: true } : t
    );
    const updatedGig = { ...gig, testers };
    void persistGig(updatedGig);
  };

  const handleRejectTester = (testerId: string) => {
    if (!gig) return;
    const updatedTesters = getTesters(gig).filter((t: any) => t.id !== testerId);
    const updatedGig = {
      ...gig,
      testers: updatedTesters,
      currentTesters: updatedTesters.length,
      assignedTestersCount: updatedTesters.length,
    };
    void persistGig(updatedGig);
  };

  const handleStartTesting = () => {
    if (!gig) return;
    const testers = getTesters(gig);
    const allAccepted = testers.length > 0 && testers.every(t => t.status === 'accepted');
    const allOpened = testers.length > 0 && testers.every(t => t.appOpened);

    if (!allAccepted) {
      alert('All testers must be accepted first');
      return;
    }
    if (!allOpened) {
      alert('All testers must open the app first');
      return;
    }

    const updatedGig = {
      ...gig,
      status: 'testing_started' as const,
      gigStatus: 'running' as const,
      startDate: new Date().toISOString(),
      currentDay: 1,
      gigProgress: 1 / 14,
    };
    void persistGig(updatedGig);
  };

  const getStatusBadge = (statusRaw: string) => {
    const status = statusRaw || 'draft';
    const config =
      STATUS_META[status] ||
      ({
        variant: 'outline',
        label: status,
      } as { variant: ComponentProps<typeof Badge>['variant']; label: string });
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  if (loading || !gig) {
    return (
      <ConsoleShell title="Gig detail" subtitle="Loading..." activePath="/dashboard">
        <div className="flex items-center justify-center p-8">
          <p className="text-console-muted">Loading gig...</p>
        </div>
      </ConsoleShell>
    );
  }

  const status = getGigStatus(gig);
  const testers = getTesters(gig);
  const currentTesters = getCurrentTesters(gig);
  const requiredTesters = getRequiredTesters(gig);
  const testerProgress =
    requiredTesters > 0 ? (currentTesters / requiredTesters) * 100 : 0;
  const allTestersAccepted =
    testers.length > 0 && testers.every((t: any) => t.status === 'accepted');
  const allTestersOpened =
    testers.length > 0 && testers.every((t: any) => t.appOpened);
  const canStartTesting =
    status === 'ready_to_test' && allTestersAccepted && allTestersOpened;
  const currentDay = getCurrentDay(gig);

  return (
    <ConsoleShell
      title={getGigTitle(gig)}
      subtitle="Gig detail"
      activePath="/dashboard"
      actions={
        <>
          <Button variant="outline" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to dashboard
            </Link>
          </Button>
          <Button variant="tonal" onClick={handleCopyLink}>
            <Copy className="mr-2 h-4 w-4" />
            Share invitation
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <CardTitle className="text-2xl text-console-ink">{getGigTitle(gig)}</CardTitle>
                <CardDescription className="text-base text-console-muted">
                  {getGigDescription(gig)}
                </CardDescription>
                <div className="mt-4 flex flex-wrap gap-2">
                  {Array.isArray(gig.techStack) ? (
                    gig.techStack.map((tech: string) => (
                      <Badge key={tech} variant="secondary">
                        {tech}
                      </Badge>
                    ))
                  ) : gig.techStack ? (
                    <Badge variant="secondary">{gig.techStack}</Badge>
                  ) : null}
                </div>
              </div>
              {getStatusBadge(status)}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <SummaryMetric
                label="Testers"
                value={`${currentTesters}/${requiredTesters || '—'}`}
              />
              <SummaryMetric
                label="Payment"
                value={`$${gig.gigAmount ?? gig.paymentAmount ?? 0}`}
              />
              <SummaryMetric
                label="Current day"
                value={currentDay ? `Day ${currentDay}/14` : 'Not started'}
              />
              <SummaryMetric
                label="Created"
                value={format(new Date(getCreatedDate(gig)), 'MMM dd, yyyy')}
              />
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 xl:grid-cols-[2fr,1fr]">
          <div className="space-y-6">
            <div className="rounded-3xl border border-console-stroke bg-white p-4 shadow-[0_25px_65px_rgba(60,64,67,0.08)]">
              <Tabs defaultValue="testers" className="w-full">
                <TabsList className="grid grid-cols-3 rounded-full bg-console-tint p-1">
                  <TabsTrigger value="testers" className="rounded-full text-sm">
                    Testers
                  </TabsTrigger>
                  <TabsTrigger value="usage" className="rounded-full text-sm">
                    Daily usage
                  </TabsTrigger>
                  <TabsTrigger value="invitation" className="rounded-full text-sm">
                    Invitation
                  </TabsTrigger>
                </TabsList>

                <div className="mt-6 space-y-6">
                  <TabsContent value="testers" className="space-y-4">
                    <Card className="border border-console-stroke shadow-none">
                      <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <CardTitle>Testers ({testers.length})</CardTitle>
                            <CardDescription>
                              Monitor approvals before starting the 14-day cycle
                            </CardDescription>
                          </div>
                          {(status === 'active' || status === 'ready_to_test') && (
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button size="sm" variant="secondary">
                                  Add tester (demo)
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Add tester</DialogTitle>
                                  <DialogDescription>
                                    Simulate a tester joining (demo mode)
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <div>
                                    <Label>Email</Label>
                                    <Input
                                      type="email"
                                      placeholder="tester@example.com"
                                      value={testerEmail}
                                      onChange={e => setTesterEmail(e.target.value)}
                                    />
                                  </div>
                                  <Button onClick={handleAddTester} className="w-full">
                                    Add tester
                                  </Button>
                                </div>
                              </DialogContent>
                            </Dialog>
                          )}
                        </div>
                        <div className="mt-4">
                          <Progress value={testerProgress} className="h-2" />
                          <p className="mt-2 text-sm text-console-muted">
                            {currentTesters} of {requiredTesters || '—'} testers joined
                          </p>
                        </div>
                      </CardHeader>
                      <CardContent>
                        {testers.length === 0 ? (
                          <div className="rounded-2xl border border-dashed border-console-stroke py-8 text-center text-console-muted">
                            No testers joined yet. Share the invitation link to get started.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {testers.map((tester: any) => (
                              <div
                                key={tester.id}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-console-stroke p-4"
                              >
                                <div>
                                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-console-ink">
                                    {tester.email}
                                    {tester.status === 'accepted' && (
                                      <Badge variant="success">Accepted</Badge>
                                    )}
                                    {tester.status === 'pending' && (
                                      <Badge variant="warning">Pending</Badge>
                                    )}
                                    {tester.appOpened && (
                                      <Badge variant="secondary">App opened</Badge>
                                    )}
                                  </div>
                                  {status === 'testing_started' &&
                                    tester.dailyUsage && (
                                    <p className="text-sm text-console-muted">
                                      Today:{' '}
                                        {tester.dailyUsage.find(
                                          (d: any) => d.day === currentDay
                                        )?.opened
                                          ? 'Active'
                                          : 'Not active'}
                                    </p>
                                  )}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {tester.status === 'pending' && (
                                    <>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleAcceptTester(tester.id)}
                                      >
                                        <CheckCircle2 className="mr-2 h-4 w-4" />
                                        Accept
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="destructive"
                                        onClick={() => handleRejectTester(tester.id)}
                                      >
                                        <XCircle className="mr-2 h-4 w-4" />
                                        Reject
                                      </Button>
                                    </>
                                  )}
                                  {tester.status === 'accepted' && !tester.appOpened && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleMarkAppOpened(tester.id)}
                                    >
                                      <Eye className="mr-2 h-4 w-4" />
                                      Mark app opened
                                    </Button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="usage">
                    <Card className="border border-console-stroke shadow-none">
                      <CardHeader>
                        <CardTitle>Daily usage tracking</CardTitle>
                        <CardDescription>
                          Monitor tester activity for each day of testing
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {status === 'testing_started' && currentDay ? (
                          <div className="space-y-4">
                            {Array.from({ length: 14 }, (_, i) => {
                              const day = i + 1;
                              const isActive = day <= currentDay!;
                              const activeTesters = testers.filter((t: any) =>
                                t.dailyUsage?.find((d: any) => d.day === day && d.opened)
                              ).length;

                              return (
                                <div
                                  key={day}
                                  className={`rounded-2xl border border-console-stroke p-4 ${
                                    isActive ? 'bg-white' : 'bg-console-tint'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                      <Calendar className="h-4 w-4" />
                                      <span className="font-semibold">Day {day}</span>
                                      {day === currentDay && (
                                        <Badge variant="secondary">Current</Badge>
                                      )}
                                    </div>
                                    <div className="text-sm text-console-muted">
                                      {activeTesters}/{testers.length} testers active
                                    </div>
                                  </div>
                                  {isActive && (
                                    <div className="mt-3 space-y-2">
                                      {testers.map((tester: any) => {
                                        const dayUsage = tester.dailyUsage?.find(
                                          (d: any) => d.day === day
                                        );
                                        return (
                                          <div
                                            key={tester.id}
                                            className="flex flex-wrap items-center justify-between rounded-2xl bg-white px-3 py-2 text-sm"
                                          >
                                            <span className="font-medium">{tester.email}</span>
                                            <div className="flex flex-wrap items-center gap-4 text-console-muted">
                                              {dayUsage?.opened ? (
                                                <>
                                                  <span className="text-[#188038]">✓ Opened</span>
                                                  <span>{dayUsage.screenshots} screenshots</span>
                                                  <span>{dayUsage.usageTime} min</span>
                                                </>
                                              ) : (
                                                <span className="text-[#d93025]">Not opened</span>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="rounded-2xl border border-dashed border-console-stroke py-10 text-center text-console-muted">
                            Testing hasn&apos;t started yet. Start testing to see daily usage.
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="invitation">
                    <Card className="border border-console-stroke shadow-none">
                      <CardHeader>
                        <CardTitle>Invitation management</CardTitle>
                        <CardDescription>Share the invitation link with testers</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <Label className="mb-2 block">Invitation link</Label>
                          <div className="flex flex-wrap gap-3">
                            <Input value={gig.invitationLink} readOnly className="flex-1" />
                            <Button onClick={handleCopyLink}>
                              <Copy className="mr-2 h-4 w-4" />
                              Copy
                            </Button>
                          </div>
                        </div>
                        <div className="rounded-2xl border border-console-stroke bg-console-tint p-4 text-sm text-console-muted">
                          <strong className="text-console-ink">Instructions:</strong> Share this link with testers.
                          They will provide their email addresses, and you can accept or reject them. Once all testers
                          are accepted and have opened the app, you can start the testing period.
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Action center</CardTitle>
                <CardDescription>Resolve any blockers before starting testing</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {status === 'ready_to_test' && canStartTesting && (
                  <Button onClick={handleStartTesting} className="w-full">
                    <Play className="mr-2 h-4 w-4" />
                    Start testing
                  </Button>
                )}
                {status === 'active' &&
                  requiredTesters > 0 &&
                  currentTesters >= requiredTesters && (
                  <ActionNotice tone="warning" message="All testers joined! Accept testers and wait for them to open the app." />
                )}
                {status === 'ready_to_test' && !allTestersAccepted && (
                  <ActionNotice tone="info" message="Accept all pending testers to proceed." />
                )}
                {status === 'ready_to_test' && allTestersAccepted && !allTestersOpened && (
                  <ActionNotice tone="info" message="Waiting for all testers to open the app." />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Status overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <StatusRow
                  label="Payment"
                  value={
                    <Badge
                      variant={
                        getPaymentStatus(gig) === 'paid' ||
                        getPaymentStatus(gig) === 'completed'
                          ? 'success'
                          : 'warning'
                      }
                    >
                      {getPaymentStatus(gig) === 'paid' ||
                      getPaymentStatus(gig) === 'completed'
                        ? 'Paid'
                        : 'Pending'}
                    </Badge>
                  }
                />
                <StatusRow
                  label="Testers joined"
                  value={
                    <span className="font-semibold text-console-ink">
                      {currentTesters}/{requiredTesters || '—'}
                    </span>
                  }
                />
                {status === 'testing_started' && currentDay && (
                  <StatusRow
                    label="Progress"
                    value={
                      <span className="font-semibold text-console-ink">
                        {currentDay}/14 days
                      </span>
                    }
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </ConsoleShell>
  );
}

function SummaryMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-console-stroke bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-console-muted">{label}</p>
      <p className="mt-2 text-xl font-semibold text-console-ink">{value}</p>
    </div>
  );
}

function ActionNotice({ tone, message }: { tone: 'warning' | 'info'; message: string }) {
  const styles =
    tone === 'warning'
      ? 'bg-[#fef7e0] border-[#fdd663] text-[#b06c00]'
      : 'bg-console-tint border-console-stroke text-console-muted';

  return (
    <div className={`rounded-2xl border px-4 py-3 text-sm ${styles}`}>
      {message}
    </div>
  );
}

function StatusRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between text-sm text-console-muted">
      <span>{label}</span>
      {value}
    </div>
  );
}


