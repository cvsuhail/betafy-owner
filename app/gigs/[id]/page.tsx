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
import { Gig, Tester, loadGigs, saveGigs } from '@/lib/data';

export default function GigDetailPage() {
  const router = useRouter();
  const params = useParams();
  const gigId = params.id as string;
  const [gig, setGig] = useState<Gig | null>(null);
  const [testerEmail, setTesterEmail] = useState('');

  useEffect(() => {
    const gigs = loadGigs();
    const foundGig = gigs.find(g => g.id === gigId);
    if (!foundGig) {
      router.push('/dashboard');
      return;
    }
    setGig(foundGig);
  }, [gigId, router]);

  const handleCopyLink = () => {
    if (gig) {
      navigator.clipboard.writeText(gig.invitationLink);
      alert('Invitation link copied!');
    }
  };

  const handleAddTester = () => {
    if (!gig || !testerEmail) return;
    if (gig.currentTesters >= gig.requiredTesters) {
      alert('Maximum testers reached');
      return;
    }
    if (gig.testers.some(t => t.email === testerEmail)) {
      alert('Tester with this email already exists');
      return;
    }

    const gigs = loadGigs();
    const updatedGigs = gigs.map(g => {
      if (g.id === gigId) {
        const newTester: Tester = {
          id: `t${Date.now()}`,
          email: testerEmail,
          status: 'pending',
          appOpened: false,
          dailyUsage: [],
        };
        const updatedTesters = [...g.testers, newTester];
        const newCurrentTesters = updatedTesters.length;
        let newStatus = g.status;

        if (newCurrentTesters >= g.requiredTesters && g.status === 'active') {
          newStatus = 'ready_to_test';
        }

        return {
          ...g,
          testers: updatedTesters,
          currentTesters: newCurrentTesters,
          status: newStatus,
        };
      }
      return g;
    });
    saveGigs(updatedGigs);
    setGig(updatedGigs.find(g => g.id === gigId) || null);
    setTesterEmail('');
  };

  const handleAcceptTester = (testerId: string) => {
    if (!gig) return;
    const gigs = loadGigs();
    const updatedGigs = gigs.map(g => {
      if (g.id === gigId) {
        const updatedTesters = g.testers.map(t =>
          t.id === testerId ? { ...t, status: 'accepted' as const } : t
        );
        return { ...g, testers: updatedTesters };
      }
      return g;
    });
    saveGigs(updatedGigs);
    setGig(updatedGigs.find(g => g.id === gigId) || null);
  };

  const handleMarkAppOpened = (testerId: string) => {
    if (!gig) return;
    const gigs = loadGigs();
    const updatedGigs = gigs.map(g => {
      if (g.id === gigId) {
        const updatedTesters = g.testers.map(t =>
          t.id === testerId ? { ...t, appOpened: true } : t
        );
        return { ...g, testers: updatedTesters };
      }
      return g;
    });
    saveGigs(updatedGigs);
    setGig(updatedGigs.find(g => g.id === gigId) || null);
  };

  const handleRejectTester = (testerId: string) => {
    if (!gig) return;
    const gigs = loadGigs();
    const updatedGigs = gigs.map(g => {
      if (g.id === gigId) {
        const updatedTesters = g.testers.filter(t => t.id !== testerId);
        return {
          ...g,
          testers: updatedTesters,
          currentTesters: updatedTesters.length,
        };
      }
      return g;
    });
    saveGigs(updatedGigs);
    setGig(updatedGigs.find(g => g.id === gigId) || null);
  };

  const handleStartTesting = () => {
    if (!gig) return;
    const allAccepted = gig.testers.every(t => t.status === 'accepted');
    const allOpened = gig.testers.every(t => t.appOpened);

    if (!allAccepted) {
      alert('All testers must be accepted first');
      return;
    }
    if (!allOpened) {
      alert('All testers must open the app first');
      return;
    }

    const gigs = loadGigs();
    const updatedGigs = gigs.map(g => {
      if (g.id === gigId) {
        return {
          ...g,
          status: 'testing_started' as const,
          startDate: new Date().toISOString(),
          currentDay: 1,
        };
      }
      return g;
    });
    saveGigs(updatedGigs);
    setGig(updatedGigs.find(g => g.id === gigId) || null);
  };

  const getStatusBadge = (status: Gig['status']) => {
    const variants: Record<
      Gig['status'],
      { variant: ComponentProps<typeof Badge>['variant']; label: string }
    > = {
      inactive: { variant: 'outline', label: 'Inactive' },
      active: { variant: 'secondary', label: 'Recruiting' },
      ready_to_test: { variant: 'warning', label: 'Ready to test' },
      testing_started: { variant: 'success', label: 'Testing' },
      completed: { variant: 'neutral', label: 'Completed' },
    };
    const config = variants[status];
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  if (!gig) {
    return null;
  }

  const testerProgress = (gig.currentTesters / gig.requiredTesters) * 100;
  const allTestersAccepted = gig.testers.length > 0 && gig.testers.every(t => t.status === 'accepted');
  const allTestersOpened = gig.testers.length > 0 && gig.testers.every(t => t.appOpened);
  const canStartTesting = gig.status === 'ready_to_test' && allTestersAccepted && allTestersOpened;

  return (
    <ConsoleShell
      title={gig.title}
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
                <CardTitle className="text-2xl text-console-ink">{gig.title}</CardTitle>
                <CardDescription className="text-base text-console-muted">
                  {gig.description}
                </CardDescription>
                <div className="mt-4 flex flex-wrap gap-2">
                  {gig.techStack.map(tech => (
                    <Badge key={tech} variant="secondary">
                      {tech}
                    </Badge>
                  ))}
                </div>
              </div>
              {getStatusBadge(gig.status)}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <SummaryMetric label="Testers" value={`${gig.currentTesters}/${gig.requiredTesters}`} />
              <SummaryMetric label="Payment" value={`$${gig.paymentAmount}`} />
              <SummaryMetric
                label="Current day"
                value={gig.currentDay ? `Day ${gig.currentDay}/14` : 'Not started'}
              />
              <SummaryMetric label="Created" value={format(new Date(gig.createdAt), 'MMM dd, yyyy')} />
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
                            <CardTitle>Testers ({gig.testers.length})</CardTitle>
                            <CardDescription>
                              Monitor approvals before starting the 14-day cycle
                            </CardDescription>
                          </div>
                          {(gig.status === 'active' || gig.status === 'ready_to_test') && (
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
                            {gig.currentTesters} of {gig.requiredTesters} testers joined
                          </p>
                        </div>
                      </CardHeader>
                      <CardContent>
                        {gig.testers.length === 0 ? (
                          <div className="rounded-2xl border border-dashed border-console-stroke py-8 text-center text-console-muted">
                            No testers joined yet. Share the invitation link to get started.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {gig.testers.map(tester => (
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
                                    {tester.appOpened && <Badge variant="secondary">App opened</Badge>}
                                  </div>
                                  {gig.status === 'testing_started' && tester.dailyUsage && (
                                    <p className="text-sm text-console-muted">
                                      Today:{' '}
                                      {tester.dailyUsage.find(d => d.day === gig.currentDay)?.opened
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
                        {gig.status === 'testing_started' && gig.currentDay ? (
                          <div className="space-y-4">
                            {Array.from({ length: 14 }, (_, i) => {
                              const day = i + 1;
                              const isActive = day <= gig.currentDay!;
                              const activeTesters = gig.testers.filter(t =>
                                t.dailyUsage?.find(d => d.day === day && d.opened)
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
                                      {day === gig.currentDay && <Badge variant="secondary">Current</Badge>}
                                    </div>
                                    <div className="text-sm text-console-muted">
                                      {activeTesters}/{gig.testers.length} testers active
                                    </div>
                                  </div>
                                  {isActive && (
                                    <div className="mt-3 space-y-2">
                                      {gig.testers.map(tester => {
                                        const dayUsage = tester.dailyUsage?.find(d => d.day === day);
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
                {gig.status === 'ready_to_test' && canStartTesting && (
                  <Button onClick={handleStartTesting} className="w-full">
                    <Play className="mr-2 h-4 w-4" />
                    Start testing
                  </Button>
                )}
                {gig.status === 'active' && gig.currentTesters >= gig.requiredTesters && (
                  <ActionNotice tone="warning" message="All testers joined! Accept testers and wait for them to open the app." />
                )}
                {gig.status === 'ready_to_test' && !allTestersAccepted && (
                  <ActionNotice tone="info" message="Accept all pending testers to proceed." />
                )}
                {gig.status === 'ready_to_test' && allTestersAccepted && !allTestersOpened && (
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
                    <Badge variant={gig.paymentStatus === 'completed' ? 'success' : 'warning'}>
                      {gig.paymentStatus === 'completed' ? 'Paid' : 'Pending'}
                    </Badge>
                  }
                />
                <StatusRow
                  label="Testers joined"
                  value={
                    <span className="font-semibold text-console-ink">
                      {gig.currentTesters}/{gig.requiredTesters}
                    </span>
                  }
                />
                {gig.status === 'testing_started' && (
                  <StatusRow
                    label="Progress"
                    value={<span className="font-semibold text-console-ink">{gig.currentDay}/14 days</span>}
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


