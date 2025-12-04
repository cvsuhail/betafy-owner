'use client';

import { ComponentProps, ReactNode, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Calendar, Copy, CheckCircle2, Eye, Play, XCircle, CreditCard, Smartphone, Edit2, Save, X, Trash2 } from 'lucide-react';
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
import { getGigById, updateGig, deleteGig } from '@/lib/firestore';

export default function GigDetailPage() {
  const router = useRouter();
  const params = useParams();
  const gigId = params.id as string;
  const [gig, setGig] = useState<any | null>(null);
  const [testerEmail, setTesterEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [invitationLink, setInvitationLink] = useState('');
  const [isEditingLink, setIsEditingLink] = useState(false);
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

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
        setInvitationLink(foundGig.invitationLink || '');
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
    const linkToCopy = invitationLink || gig?.invitationLink;
    if (linkToCopy) {
      navigator.clipboard.writeText(linkToCopy);
      alert('Invitation link copied!');
    } else {
      alert('Invitation link is not available yet.');
    }
  };

  const handleSaveInvitationLink = async () => {
    if (!gig) return;
    
    // Basic URL validation
    if (invitationLink && !invitationLink.match(/^https?:\/\/.+/)) {
      alert('Please enter a valid URL starting with http:// or https://');
      return;
    }

    setIsSavingLink(true);
    try {
      await updateGig(gigId, {
        invitationLink: invitationLink || undefined,
      });
      const updatedGig = { ...gig, invitationLink };
      setGig(updatedGig);
      setIsEditingLink(false);
      // Show success feedback
      alert('Invitation link updated successfully!');
    } catch (error) {
      console.error('Error updating invitation link:', error);
      alert('Failed to update invitation link. Please try again.');
    } finally {
      setIsSavingLink(false);
    }
  };

  const handleCancelEditLink = () => {
    setInvitationLink(gig?.invitationLink || '');
    setIsEditingLink(false);
  };

  const handleDeleteGig = async () => {
    if (!gig) return;
    
    setIsDeleting(true);
    try {
      await deleteGig(gigId);
      // Navigate to dashboard after successful deletion
      router.push('/dashboard');
    } catch (error) {
      console.error('Error deleting gig:', error);
      alert('Failed to delete gig. Please try again.');
      setIsDeleting(false);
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

  const handleToggleAppOpened = (testerId: string) => {
    if (!gig) return;
    const testers = getTesters(gig).map((t: any) =>
      t.id === testerId ? { ...t, appOpened: !t.appOpened } : t
    );
    
    // Check if all testers have opened the app and are accepted
    const allAccepted = testers.length > 0 && testers.every((t: any) => t.status === 'accepted');
    const allOpened = testers.length > 0 && testers.every((t: any) => t.appOpened);
    const status = getGigStatus(gig);
    
    let updatedGig: any = { ...gig, testers };
    
    // Auto-start testing if all testers are accepted and have opened the app
    if (allAccepted && allOpened && (status === 'ready_to_test' || status === 'active')) {
      updatedGig = {
        ...updatedGig,
        status: 'testing_started' as const,
        gigStatus: 'running' as const,
        startDate: new Date().toISOString(),
        currentDay: 1,
        gigProgress: 1 / 14,
      };
    }
    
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
  const openedTestersCount = testers.filter((t: any) => t.appOpened).length;
  const appOpenedProgress = testers.length > 0 ? (openedTestersCount / testers.length) * 100 : 0;
  const canStartTesting =
    status === 'ready_to_test' && allTestersAccepted && allTestersOpened;
  const currentDay = getCurrentDay(gig);
  const paymentStatus = getPaymentStatus(gig);
  const isPaymentPending = paymentStatus === 'pending';
  const isPaid = paymentStatus === 'paid' || paymentStatus === 'completed';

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
          <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                variant="destructive" 
                className="bg-red-600 hover:bg-red-700"
                disabled={isPaid}
                title={isPaid ? 'Cannot delete paid gigs' : 'Delete gig'}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete gig
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete gig</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete &quot;{getGigTitle(gig)}&quot;? This action cannot be undone and will permanently remove all associated data including testers and progress.
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-wrap justify-end gap-3 mt-4">
                <Button
                  variant="outline"
                  onClick={() => setIsDeleteDialogOpen(false)}
                  disabled={isDeleting}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDeleteGig}
                  disabled={isDeleting}
                  className="bg-red-600 hover:bg-red-700"
                >
                  {isDeleting ? 'Deleting...' : 'Delete gig'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </>
      }
    >
      <div className="space-y-6">
        <Card className="shadow-[0_20px_60px_rgba(60,64,67,0.08)]">
          <CardHeader className="bg-gradient-to-r from-white to-[#e8f0fe]/20">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex-1">
                <CardTitle className="text-3xl font-bold text-console-ink">{getGigTitle(gig)}</CardTitle>
                <CardDescription className="mt-2 text-base text-console-muted">
                  {getGigDescription(gig)}
                </CardDescription>
                <div className="mt-4 flex flex-wrap gap-2">
                  {Array.isArray(gig.techStack) ? (
                    gig.techStack.map((tech: string) => (
                      <Badge key={tech} variant="secondary" className="rounded-full px-3 py-1 font-semibold">
                        {tech}
                      </Badge>
                    ))
                  ) : gig.techStack ? (
                    <Badge variant="secondary" className="rounded-full px-3 py-1 font-semibold">{gig.techStack}</Badge>
                  ) : null}
                </div>
              </div>
              <div className="transition-transform duration-300 hover:scale-105">
                {getStatusBadge(status)}
              </div>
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
            <div className="rounded-3xl border-2 border-console-stroke bg-white p-6 shadow-[0_25px_65px_rgba(60,64,67,0.08)]">
              <Tabs defaultValue="testers" className="w-full">
                <TabsList className="grid grid-cols-3 rounded-full bg-console-tint p-1.5 shadow-inner">
                  <TabsTrigger value="testers" className="rounded-full text-sm font-semibold transition-all duration-300 data-[state=active]:bg-[#1a73e8] data-[state=active]:text-white data-[state=active]:shadow-md">
                    Testers
                  </TabsTrigger>
                  <TabsTrigger value="usage" className="rounded-full text-sm font-semibold transition-all duration-300 data-[state=active]:bg-[#1a73e8] data-[state=active]:text-white data-[state=active]:shadow-md">
                    Daily usage
                  </TabsTrigger>
                  <TabsTrigger value="invitation" className="rounded-full text-sm font-semibold transition-all duration-300 data-[state=active]:bg-[#1a73e8] data-[state=active]:text-white data-[state=active]:shadow-md">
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
                        <div className="mt-4 space-y-3">
                          <div>
                            <div className="mb-1 flex items-center justify-between text-xs">
                              <span className="text-console-muted">Testers joined</span>
                              <span className="font-semibold text-console-ink">{currentTesters}/{requiredTesters || '—'}</span>
                            </div>
                            <Progress value={testerProgress} className="h-2" />
                          </div>
                          {testers.length > 0 && (
                            <div>
                              <div className="mb-1 flex items-center justify-between text-xs">
                                <span className="flex items-center gap-1.5 text-console-muted">
                                  <Smartphone className="h-3.5 w-3.5" />
                                  App opened
                                </span>
                                <span className="font-semibold text-console-ink">{openedTestersCount}/{testers.length}</span>
                              </div>
                              <Progress value={appOpenedProgress} className="h-2" />
                              <p className="mt-1 text-xs text-console-muted">
                                {openedTestersCount === testers.length 
                                  ? 'All testers have opened the app ✓' 
                                  : `${testers.length - openedTestersCount} tester${testers.length - openedTestersCount === 1 ? '' : 's'} still need to open the app`}
                              </p>
                            </div>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent>
                        {testers.length === 0 ? (
                          <div className="rounded-2xl border border-dashed border-console-stroke py-8 text-center text-console-muted">
                            No testers joined yet. Share the invitation link to get started.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {testers.map((tester: any, index: number) => (
                              <div
                                key={tester.id}
                                className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-console-stroke bg-white p-5 shadow-sm transition-all duration-300 hover:border-[#1a73e8]/30 hover:bg-[#e8f0fe]/30 hover:shadow-md"
                                style={{ animationDelay: `${index * 50}ms` }}
                              >
                                <div className="flex-1">
                                  <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-console-ink">
                                    {tester.email}
                                    {tester.status === 'accepted' && (
                                      <Badge variant="success" className="rounded-full px-3 py-1 font-semibold transition-transform duration-300 group-hover:scale-105">Accepted</Badge>
                                    )}
                                    {tester.status === 'pending' && (
                                      <Badge variant="warning" className="rounded-full px-3 py-1 font-semibold transition-transform duration-300 group-hover:scale-105">Pending</Badge>
                                    )}
                                    {tester.appOpened ? (
                                      <Badge className="rounded-full border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 to-emerald-100 px-3 py-1 font-semibold text-emerald-700 transition-transform duration-300 group-hover:scale-105">
                                        <Smartphone className="mr-1.5 inline h-3.5 w-3.5" />
                                        App opened
                                      </Badge>
                                    ) : tester.status === 'accepted' && (
                                      <Badge variant="outline" className="rounded-full border-amber-300 bg-amber-50 px-3 py-1 font-semibold text-amber-700">
                                        <Smartphone className="mr-1.5 inline h-3.5 w-3.5" />
                                        App not opened
                                      </Badge>
                                    )}
                                  </div>
                                  {status === 'testing_started' &&
                                    tester.dailyUsage && (
                                    <p className="mt-2 text-sm font-medium text-console-muted">
                                      Today:{' '}
                                        <span className={`font-semibold ${
                                          tester.dailyUsage.find(
                                            (d: any) => d.day === currentDay
                                          )?.opened
                                            ? 'text-emerald-600'
                                            : 'text-amber-600'
                                        }`}>
                                          {tester.dailyUsage.find(
                                            (d: any) => d.day === currentDay
                                          )?.opened
                                            ? 'Active'
                                            : 'Not active'}
                                        </span>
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
                                        className="transition-all duration-300 hover:scale-105 hover:bg-emerald-50 hover:border-emerald-300"
                                      >
                                        <CheckCircle2 className="mr-2 h-4 w-4" />
                                        Accept
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="destructive"
                                        onClick={() => handleRejectTester(tester.id)}
                                        className="transition-all duration-300 hover:scale-105"
                                      >
                                        <XCircle className="mr-2 h-4 w-4" />
                                        Reject
                                      </Button>
                                    </>
                                  )}
                                  {tester.status === 'accepted' && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleToggleAppOpened(tester.id)}
                                      className={tester.appOpened 
                                        ? "border-2 border-emerald-300 bg-emerald-50 font-semibold text-emerald-700 transition-all duration-300 hover:scale-105 hover:bg-emerald-100" 
                                        : "border-2 border-amber-300 bg-amber-50 font-semibold text-amber-700 transition-all duration-300 hover:scale-105 hover:bg-amber-100"}
                                    >
                                      <Smartphone className="mr-2 h-4 w-4" />
                                      {tester.appOpened ? 'Mark app closed' : 'Mark app opened'}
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
                    <Card className="border-2 border-console-stroke shadow-sm">
                      <CardHeader className="bg-gradient-to-r from-white to-[#e8f0fe]/20">
                        <CardTitle className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a73e8] text-white text-sm">🔗</span>
                          Invitation management
                        </CardTitle>
                        <CardDescription>Share the invitation link with testers</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <div className="mb-2 flex items-center justify-between">
                            <Label className="text-sm font-semibold">Invitation link</Label>
                            {!isEditingLink && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setIsEditingLink(true)}
                                className="text-[#1a73e8] hover:bg-[#e8f0fe]"
                              >
                                <Edit2 className="mr-1.5 h-3.5 w-3.5" />
                                Edit
                              </Button>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-3">
                            <Input
                              value={invitationLink}
                              onChange={(e) => setInvitationLink(e.target.value)}
                              readOnly={!isEditingLink}
                              placeholder="https://play.google.com/apps/testing/your.app.package"
                              className={`flex-1 ${!isEditingLink ? 'bg-console-tint' : 'bg-white border-2 border-[#1a73e8]/30 focus:border-[#1a73e8]'}`}
                            />
                            {isEditingLink ? (
                              <>
                                <Button
                                  onClick={handleSaveInvitationLink}
                                  disabled={isSavingLink}
                                  className="bg-[#1a73e8] hover:bg-[#1558b0]"
                                >
                                  <Save className="mr-2 h-4 w-4" />
                                  {isSavingLink ? 'Saving...' : 'Save'}
                                </Button>
                                <Button
                                  variant="outline"
                                  onClick={handleCancelEditLink}
                                  disabled={isSavingLink}
                                >
                                  <X className="mr-2 h-4 w-4" />
                                  Cancel
                                </Button>
                              </>
                            ) : (
                              <Button onClick={handleCopyLink} variant="secondary">
                                <Copy className="mr-2 h-4 w-4" />
                                Copy
                              </Button>
                            )}
                          </div>
                          {isEditingLink && (
                            <p className="mt-2 text-xs text-console-muted">
                              Enter a valid URL starting with http:// or https://
                            </p>
                          )}
                        </div>
                        <div className="rounded-2xl border-2 border-[#1a73e8]/20 bg-gradient-to-br from-[#e8f0fe] to-[#d2e3fc] p-4 text-sm shadow-sm">
                          <strong className="font-semibold text-console-ink">Instructions:</strong>
                          <ul className="mt-2 space-y-1.5 text-console-muted">
                            <li>• Share this link with testers to join your testing program</li>
                            <li>• Testers will provide their email addresses when they join</li>
                            <li>• You can accept or reject testers from the Testers tab</li>
                            <li>• Once all testers are accepted and have opened the app, testing will start automatically</li>
                          </ul>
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
                {isPaymentPending && (
                  <Button 
                    className="w-full bg-gradient-to-r from-[#1a73e8] to-[#4285f4] hover:from-[#1558b0] hover:to-[#1a73e8] shadow-lg transition-all duration-300 hover:scale-105" 
                    asChild
                  >
                    <Link href={`/gigs/${gigId}/payment`}>
                      <CreditCard className="mr-2 h-4 w-4" />
                      Complete Payment
                    </Link>
                  </Button>
                )}
                {status === 'ready_to_test' && canStartTesting && !isPaymentPending && (
                  <Button onClick={handleStartTesting} className="w-full">
                    <Play className="mr-2 h-4 w-4" />
                    Start testing
                  </Button>
                )}
                {isPaymentPending && (
                  <ActionNotice tone="warning" message="Payment is pending. Complete payment to activate the gig." />
                )}
                {status === 'active' &&
                  requiredTesters > 0 &&
                  currentTesters >= requiredTesters && (
                  <ActionNotice tone="warning" message="All testers joined! Accept testers and wait for them to open the app." />
                )}
                {status === 'ready_to_test' && !allTestersAccepted && !isPaymentPending && (
                  <ActionNotice tone="info" message="Accept all pending testers to proceed." />
                )}
                {status === 'ready_to_test' && allTestersAccepted && !allTestersOpened && !isPaymentPending && (
                  <ActionNotice tone="info" message={`Waiting for ${testers.length - openedTestersCount} tester${testers.length - openedTestersCount === 1 ? '' : 's'} to open the app.`} />
                )}
                {status === 'ready_to_test' && allTestersAccepted && allTestersOpened && !isPaymentPending && (
                  <ActionNotice tone="info" message="All testers have opened the app! Testing will start automatically or you can click 'Start testing'." />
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
                {testers.length > 0 && (
                  <StatusRow
                    label="App opened"
                    value={
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-console-ink">
                          {openedTestersCount}/{testers.length}
                        </span>
                        {openedTestersCount === testers.length && (
                          <span className="text-emerald-600">✓</span>
                        )}
                      </div>
                    }
                  />
                )}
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
    <div className="group relative overflow-hidden rounded-2xl border-2 border-console-stroke bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#1a73e8]/30 hover:bg-[#e8f0fe]/30 hover:shadow-md">
      <div className="absolute inset-0 bg-gradient-to-br from-[#e8f0fe]/0 to-[#e8f0fe]/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <div className="relative">
        <p className="text-xs font-bold uppercase tracking-wide text-console-muted">{label}</p>
        <p className="mt-3 text-2xl font-bold text-console-ink transition-transform duration-300 group-hover:scale-105">{value}</p>
      </div>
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




