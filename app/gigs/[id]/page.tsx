'use client';

import { ComponentProps, ReactNode, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Calendar, Copy, CheckCircle2, Eye, Play, XCircle, CreditCard, Smartphone, Edit2, Save, X, Trash2, Users, RefreshCw, Key } from 'lucide-react';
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
import { getGigById, updateGig, deleteGig, generateOrRefreshClaimCode, getClaimCodeForTester, checkTesterClaimStatus } from '@/lib/firestore';

export default function GigDetailPage() {
  const router = useRouter();
  const params = useParams();
  const gigId = params.id as string;
  const [gig, setGig] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [invitationLink, setInvitationLink] = useState('');
  const [isEditingLink, setIsEditingLink] = useState(false);
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [claimCodes, setClaimCodes] = useState<Record<string, { code: string; expiresAt: string }>>({});
  const [refreshingCodes, setRefreshingCodes] = useState<Record<string, boolean>>({});
  const [claimStatuses, setClaimStatuses] = useState<Record<string, {
    isClaimed: boolean;
    installId?: string;
    deviceId?: string;
    claimedAt?: string;
    claimCodeUsed?: boolean;
  }>>({});

  // Helpers to support both old (local mock) and new (Firestore) gig structures
  const getGigStatus = (g: any) => g?.gigStatus || g?.status || 'draft';
  const getGigTitle = (g: any) => g?.gigName || g?.title || 'Untitled gig';
  const getGigDescription = (g: any) => g?.gigDescription || g?.description || '';
  const getCurrentTesters = (g: any) => {
    // Always use actual testers count from the testers map/array
    const testers = getTesters(g);
    return testers.length;
  };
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
    if (Array.isArray(g.testers)) {
      // Filter out any null/undefined entries
      return g.testers.filter((t: any) => t != null);
    }
    if (typeof g.testers === 'object') {
      // Handle Firestore map structure where keys are testerIds
      return Object.entries(g.testers)
        .filter(([_, testerData]: [string, any]) => testerData != null)
        .map(([testerId, testerData]: [string, any]) => {
          // Normalize the tester data structure
          return {
            id: testerId, // Use the map key as id
            testerId: testerData.testerId || testerId,
            email: testerData.testerDetails?.email || testerData.email || '',
            name: testerData.testerDetails?.name || testerData.name || '',
            rating: testerData.testerDetails?.rating || testerData.rating || 0,
            status: testerData.status || 'pending',
            appOpened: testerData.totalOpenCount > 0 || testerData.appOpened || false,
            totalOpenCount: testerData.totalOpenCount || 0,
            totalUsageDuration: testerData.totalUsageDuration || 0,
            continuousDays: testerData.continuousDays || 0,
            missedDays: testerData.missedDays || 0,
            joinedAt: testerData.joinedAt || '',
            lastUsedAt: testerData.lastUsedAt || '',
            days: testerData.days || {},
            deviceSnapshot: testerData.deviceSnapshot || {},
            // Keep original data for compatibility
            ...testerData,
          };
        });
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
        console.log('Loading gig detail for ID:', gigId);
        const foundGig = await getGigById(gigId);
        if (!foundGig) {
          console.error('Gig not found for ID:', gigId);
          alert(`Gig not found: ${gigId}. Redirecting to dashboard...`);
          router.push('/dashboard');
          return;
        }
        console.log('Gig loaded successfully:', foundGig.id, foundGig.gigName || foundGig.gigId);
        setGig(foundGig);
        setInvitationLink(foundGig.invitationLink || '');
        
        // Load claim codes and claim statuses for all testers
        const testers = getTesters(foundGig);
        const codes: Record<string, { code: string; expiresAt: string }> = {};
        const statuses: Record<string, {
          isClaimed: boolean;
          installId?: string;
          deviceId?: string;
          claimedAt?: string;
          claimCodeUsed?: boolean;
        }> = {};
        
        for (const tester of testers) {
          const testerId = tester.id || tester.testerId;
          if (testerId) {
            // Get claim code
            const claimData = await getClaimCodeForTester(gigId, testerId);
            if (claimData) {
              codes[testerId] = {
                code: claimData.claimCode,
                expiresAt: claimData.expiresAt,
              };
            }
            
            // Check claim status
            const claimStatus = await checkTesterClaimStatus(gigId, testerId);
            statuses[testerId] = claimStatus;
          }
        }
        setClaimCodes(codes);
        setClaimStatuses(statuses);
      } catch (error) {
        console.error('Error loading gig detail:', error);
        router.push('/dashboard');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [gigId, router]);

  const handleRefreshClaimCode = async (testerId: string) => {
    if (!gig) return;
    
    setRefreshingCodes(prev => ({ ...prev, [testerId]: true }));
    try {
      const claimData = await generateOrRefreshClaimCode(
        gigId,
        testerId,
        gig.appPackageName || ''
      );
      
      setClaimCodes(prev => ({
        ...prev,
        [testerId]: {
          code: claimData.claimCode,
          expiresAt: claimData.expiresAt,
        },
      }));
      
      // Reload gig to get updated tester data
      const updatedGig = await getGigById(gigId);
      if (updatedGig) {
        setGig(updatedGig);
      }
      
      // Refresh claim status
      const claimStatus = await checkTesterClaimStatus(gigId, testerId);
      setClaimStatuses(prev => ({
        ...prev,
        [testerId]: claimStatus,
      }));
      
      alert('Claim code refreshed successfully!');
    } catch (error) {
      console.error('Error refreshing claim code:', error);
      alert('Failed to refresh claim code. Please try again.');
    } finally {
      setRefreshingCodes(prev => ({ ...prev, [testerId]: false }));
    }
  };

  const handleRefreshClaimStatuses = async () => {
    if (!gig) return;
    
    const testers = getTesters(gig);
    const statuses: Record<string, {
      isClaimed: boolean;
      installId?: string;
      deviceId?: string;
      claimedAt?: string;
      claimCodeUsed?: boolean;
    }> = {};
    
    for (const tester of testers) {
      const testerId = tester.id || tester.testerId;
      if (testerId) {
        const claimStatus = await checkTesterClaimStatus(gigId, testerId);
        statuses[testerId] = claimStatus;
      }
    }
    
    setClaimStatuses(statuses);
    
    // Also reload gig to get latest tester data
    const updatedGig = await getGigById(gigId);
    if (updatedGig) {
      setGig(updatedGig);
    }
  };

  const handleCopyClaimCode = (code: string) => {
    navigator.clipboard.writeText(code);
    alert('Claim code copied to clipboard!');
  };

  const isClaimCodeExpired = (expiresAt: string): boolean => {
    return new Date() >= new Date(expiresAt);
  };

  const getTimeUntilExpiry = (expiresAt: string): string => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffMs = expiry.getTime() - now.getTime();
    
    if (diffMs <= 0) return 'Expired';
    
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Expiring soon';
    if (diffMins < 60) return `${diffMins} min left`;
    
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return `${hours}h ${mins}m left`;
  };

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

  // Helper to convert testers array back to Firestore map structure
  const testersArrayToMap = (testersArray: any[]): Record<string, any> => {
    const testersMap: Record<string, any> = {};
    testersArray.forEach((tester: any) => {
      const key = tester.testerId || tester.id;
      // Reconstruct the Firestore structure
      testersMap[key] = {
        testerId: key,
        testerDetails: {
          email: tester.email,
          name: tester.name,
          rating: tester.rating || 0,
        },
        status: tester.status,
        totalOpenCount: tester.totalOpenCount || (tester.appOpened ? 1 : 0),
        totalUsageDuration: tester.totalUsageDuration || 0,
        continuousDays: tester.continuousDays || 0,
        missedDays: tester.missedDays || 0,
        joinedAt: tester.joinedAt || new Date().toISOString(),
        lastUsedAt: tester.lastUsedAt || (tester.appOpened ? new Date().toISOString() : ''),
        days: tester.days || {},
        deviceSnapshot: tester.deviceSnapshot || {},
        // Preserve other fields
        ...(tester.deviceId && { deviceId: tester.deviceId }),
        ...(tester.installId && { installId: tester.installId }),
        ...(tester.isEmulator !== undefined && { isEmulator: tester.isEmulator }),
        ...(tester.isRooted !== undefined && { isRooted: tester.isRooted }),
      };
    });
    return testersMap;
  };

  const persistGig = async (updated: any) => {
    setGig(updated);
    try {
      // Convert testers array to map if it's an array
      let testersData = updated.testers;
      if (Array.isArray(updated.testers)) {
        testersData = testersArrayToMap(updated.testers);
      }
      
      await updateGig(gigId, {
        testers: testersData,
        assignedTestersCount: getCurrentTesters(updated),
        currentTesters: getCurrentTesters(updated),
        gigStatus: getGigStatus(updated),
        status: updated.status, // keep old field if present
      });
    } catch (error) {
      console.error('Error updating gig testers:', error);
    }
  };


  const handleAcceptTester = async (testerId: string) => {
    if (!gig) return;
    const testers = getTesters(gig).map((t: any) => {
      const tId = t.id || t.testerId;
      return (tId === testerId) ? { ...t, status: 'active' as const } : t;
    });
    const updatedGig = { ...gig, testers };
    await persistGig(updatedGig);
    
    // Generate claim code if tester doesn't have one
    if (!claimCodes[testerId]) {
      try {
        const claimData = await generateOrRefreshClaimCode(
          gigId,
          testerId,
          gig.appPackageName || ''
        );
        setClaimCodes(prev => ({
          ...prev,
          [testerId]: {
            code: claimData.claimCode,
            expiresAt: claimData.expiresAt,
          },
        }));
      } catch (error) {
        console.error('Error generating claim code on accept:', error);
        // Don't block the accept action if claim code generation fails
      }
    }
    
    // Refresh claim status
    try {
      const claimStatus = await checkTesterClaimStatus(gigId, testerId);
      setClaimStatuses(prev => ({
        ...prev,
        [testerId]: claimStatus,
      }));
    } catch (error) {
      console.error('Error checking claim status on accept:', error);
    }
    
    // Reload gig to get updated data
    const reloadedGig = await getGigById(gigId);
    if (reloadedGig) {
      setGig(reloadedGig);
    }
  };

  const handleToggleAppOpened = (testerId: string) => {
    if (!gig) return;
    const testers = getTesters(gig).map((t: any) => {
      const tId = t.id || t.testerId;
      if (tId === testerId) {
        const newAppOpened = !t.appOpened;
        return {
          ...t,
          appOpened: newAppOpened,
          totalOpenCount: newAppOpened ? Math.max(1, t.totalOpenCount || 0) : 0,
          lastUsedAt: newAppOpened ? new Date().toISOString() : t.lastUsedAt,
        };
      }
      return t;
    });
    
    // Check if all testers have opened the app and are accepted/active
    const allAccepted = testers.length > 0 && testers.every((t: any) => t.status === 'active' || t.status === 'accepted');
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
    const updatedTesters = getTesters(gig).filter((t: any) => {
      const tId = t.id || t.testerId;
      return tId !== testerId;
    });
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
    const allAccepted = testers.length > 0 && testers.every(t => t.status === 'accepted' || t.status === 'active');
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
    testers.length > 0 && testers.every((t: any) => t.status === 'accepted' || t.status === 'active');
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
            <div className="rounded-3xl border-2 border-console-stroke dark:border-[#1e293b] bg-white dark:bg-[#0f172a] p-6 shadow-[0_25px_65px_rgba(60,64,67,0.08)] dark:shadow-[0_25px_65px_rgba(0,0,0,0.4)]">
              <Tabs defaultValue="testers" className="w-full">
                <TabsList className="grid grid-cols-3 rounded-full bg-console-tint dark:bg-[#1e293b] p-1.5 shadow-inner">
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
                    {/* Summary Cards */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Card className="border-2 border-console-stroke dark:border-[#1e293b] bg-gradient-to-br from-white to-[#e8f0fe]/20 dark:from-[#0f172a] dark:to-[#1e3a5f]/20 shadow-sm">
                        <CardContent className="p-6">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-semibold text-console-muted uppercase tracking-wide">Joined Testers</p>
                              <p className="mt-2 text-3xl font-bold text-[#1a73e8] dark:text-[#8ab4f8]">
                                {currentTesters}
                                <span className="ml-2 text-lg font-normal text-console-muted">/ {requiredTesters || '—'}</span>
                              </p>
                              <p className="mt-1 text-xs text-console-muted">
                                {requiredTesters > 0 
                                  ? `${requiredTesters - currentTesters} more needed`
                                  : 'No limit set'}
                              </p>
                            </div>
                            <div className="rounded-full bg-[#e8f0fe] dark:bg-[#1e3a5f] p-4">
                              <Users className="h-8 w-8 text-[#1a73e8] dark:text-[#8ab4f8]" />
                            </div>
                          </div>
                          <div className="mt-4">
                            <Progress value={testerProgress} className="h-2" />
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="border-2 border-console-stroke dark:border-[#1e293b] bg-gradient-to-br from-white to-emerald-50/20 dark:from-[#0f172a] dark:to-emerald-950/20 shadow-sm">
                        <CardContent className="p-6">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-semibold text-console-muted uppercase tracking-wide">App Opened</p>
                              <p className="mt-2 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                                {openedTestersCount}
                                <span className="ml-2 text-lg font-normal text-console-muted">/ {testers.length || 0}</span>
                              </p>
                              <p className="mt-1 text-xs text-console-muted">
                                {openedTestersCount === testers.length && testers.length > 0
                                  ? 'All testers opened ✓'
                                  : testers.length > 0
                                  ? `${testers.length - openedTestersCount} still need to open`
                                  : 'No testers yet'}
                              </p>
                            </div>
                            <div className="rounded-full bg-emerald-100 dark:bg-emerald-900/30 p-4">
                              <Smartphone className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                            </div>
                          </div>
                          {testers.length > 0 && (
                            <div className="mt-4">
                              <Progress value={appOpenedProgress} className="h-2" />
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </div>

                    <Card className="border border-console-stroke shadow-none">
                      <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <CardTitle>Testers ({testers.length})</CardTitle>
                            <CardDescription>
                              Monitor approvals and claim status before starting the 14-day cycle
                            </CardDescription>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleRefreshClaimStatuses}
                            className="border-[#1a73e8]/30 hover:bg-[#e8f0fe]"
                          >
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Refresh Status
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        {testers.length === 0 ? (
                          <div className="rounded-2xl border border-dashed border-console-stroke py-8 text-center text-console-muted">
                            No testers joined yet. Share the invitation link to get started.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {testers.map((tester: any, index: number) => {
                              const testerKey = tester.id || tester.testerId || `tester-${index}`;
                              return (
                              <div
                                key={testerKey}
                                className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-console-stroke dark:border-[#1e293b] bg-white dark:bg-[#0f172a] p-5 shadow-sm transition-all duration-300 hover:border-[#1a73e8]/30 dark:hover:border-[#8ab4f8]/30 hover:bg-[#e8f0fe]/30 dark:hover:bg-[#1e3a5f]/30 hover:shadow-md"
                                style={{ animationDelay: `${index * 50}ms` }}
                              >
                                <div className="flex-1">
                                  <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-console-ink">
                                    <div>
                                      <div>{tester.email || tester.testerDetails?.email || 'No email'}</div>
                                      {tester.name && (
                                        <div className="text-xs font-normal text-console-muted">{tester.name}</div>
                                      )}
                                    </div>
                                    {(tester.status === 'accepted' || tester.status === 'active') && (
                                      <Badge variant="success" className="rounded-full px-3 py-1 font-semibold transition-transform duration-300 group-hover:scale-105">
                                        {tester.status === 'active' ? 'Active' : 'Accepted'}
                                      </Badge>
                                    )}
                                    {tester.status === 'pending' && (
                                      <Badge variant="warning" className="rounded-full px-3 py-1 font-semibold transition-transform duration-300 group-hover:scale-105">Pending</Badge>
                                    )}
                                    {/* Claim Status Badge */}
                                    {claimStatuses[testerKey]?.isClaimed ? (
                                      <Badge className="rounded-full border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 to-emerald-100 px-3 py-1 font-semibold text-emerald-700 transition-transform duration-300 group-hover:scale-105">
                                        <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5" />
                                        Claimed
                                      </Badge>
                                    ) : claimStatuses[testerKey]?.claimCodeUsed === true ? (
                                      <Badge variant="outline" className="rounded-full border-amber-300 bg-amber-50 px-3 py-1 font-semibold text-amber-700">
                                        <XCircle className="mr-1.5 inline h-3.5 w-3.5" />
                                        Claim failed
                                      </Badge>
                                    ) : (tester.status === 'accepted' || tester.status === 'active') ? (
                                      <Badge variant="outline" className="rounded-full border-blue-300 bg-blue-50 px-3 py-1 font-semibold text-blue-700">
                                        <Key className="mr-1.5 inline h-3.5 w-3.5" />
                                        Not claimed
                                      </Badge>
                                    ) : null}
                                    
                                    {/* App Opened Status */}
                                    {tester.appOpened ? (
                                      <Badge className="rounded-full border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 to-emerald-100 px-3 py-1 font-semibold text-emerald-700 transition-transform duration-300 group-hover:scale-105">
                                        <Smartphone className="mr-1.5 inline h-3.5 w-3.5" />
                                        App opened
                                      </Badge>
                                    ) : claimStatuses[testerKey]?.isClaimed && (
                                      <Badge variant="outline" className="rounded-full border-amber-300 bg-amber-50 px-3 py-1 font-semibold text-amber-700">
                                        <Smartphone className="mr-1.5 inline h-3.5 w-3.5" />
                                        App not opened
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-console-muted">
                                    {tester.totalOpenCount > 0 && (
                                      <span>Opened: {tester.totalOpenCount} times</span>
                                    )}
                                    {tester.totalUsageDuration > 0 && (
                                      <span>Usage: {Math.round(tester.totalUsageDuration / 60)} min</span>
                                    )}
                                    {tester.continuousDays > 0 && (
                                      <span>Streak: {tester.continuousDays} days</span>
                                    )}
                                    {tester.rating > 0 && (
                                      <span>Rating: {tester.rating}/5</span>
                                    )}
                                  </div>
                                  {/* Claim Status Info */}
                                  {claimStatuses[testerKey] && (
                                    <div className="mt-3 space-y-2">
                                      {claimStatuses[testerKey].isClaimed ? (
                                        <div className="rounded-xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 to-emerald-100 p-3">
                                          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                                            <CheckCircle2 className="h-4 w-4" />
                                            Successfully Claimed
                                          </div>
                                          {claimStatuses[testerKey].claimedAt && (
                                            <div className="mt-1 text-xs text-emerald-600">
                                              Claimed: {format(new Date(claimStatuses[testerKey].claimedAt!), 'MMM dd, yyyy HH:mm')}
                                            </div>
                                          )}
                                        </div>
                                      ) : (
                                        <div className="rounded-xl border-2 border-blue-300 bg-gradient-to-r from-blue-50 to-blue-100 p-3">
                                          <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
                                            <Key className="h-4 w-4" />
                                            Waiting for Claim
                                          </div>
                                          <div className="mt-1 text-xs text-blue-600">
                                            Tester needs to enter claim code in the app
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                  
                                  {/* Claim Code Display */}
                                  {claimCodes[testerKey] && (
                                    <div className="mt-3 rounded-xl border-2 border-[#1a73e8]/30 bg-gradient-to-r from-[#e8f0fe] to-[#d2e3fc] p-3">
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex-1">
                                          <div className="flex items-center gap-2 text-xs font-semibold text-console-muted uppercase tracking-wide">
                                            <Key className="h-3.5 w-3.5" />
                                            Claim Code
                                          </div>
                                          <div className="mt-1.5 flex items-center gap-2">
                                            <code className="rounded-lg bg-white px-3 py-1.5 text-base font-bold text-[#1a73e8] shadow-sm">
                                              {claimCodes[testerKey].code}
                                            </code>
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              onClick={() => handleCopyClaimCode(claimCodes[testerKey].code)}
                                              className="h-8 w-8 p-0 hover:bg-white/80"
                                            >
                                              <Copy className="h-4 w-4 text-[#1a73e8]" />
                                            </Button>
                                          </div>
                                          <div className={`mt-1.5 text-xs font-medium ${
                                            isClaimCodeExpired(claimCodes[testerKey].expiresAt)
                                              ? 'text-red-600'
                                              : 'text-console-muted'
                                          }`}>
                                            {getTimeUntilExpiry(claimCodes[testerKey].expiresAt)}
                                          </div>
                                        </div>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => handleRefreshClaimCode(testerKey)}
                                          disabled={refreshingCodes[testerKey]}
                                          className="border-[#1a73e8]/30 hover:bg-white hover:border-[#1a73e8]"
                                        >
                                          <RefreshCw className={`mr-2 h-3.5 w-3.5 ${refreshingCodes[testerKey] ? 'animate-spin' : ''}`} />
                                          {refreshingCodes[testerKey] ? 'Refreshing...' : 'Refresh'}
                                        </Button>
                                      </div>
                                    </div>
                                  )}
                                  {!claimCodes[testerKey] && (tester.status === 'accepted' || tester.status === 'active') && (
                                    <div className="mt-3">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleRefreshClaimCode(testerKey)}
                                        disabled={refreshingCodes[testerKey]}
                                        className="border-[#1a73e8]/30 text-[#1a73e8] hover:bg-[#e8f0fe]"
                                      >
                                        <Key className="mr-2 h-3.5 w-3.5" />
                                        {refreshingCodes[testerKey] ? 'Generating...' : 'Generate Claim Code'}
                                      </Button>
                                    </div>
                                  )}
                                  {status === 'testing_started' && tester.days && currentDay && (
                                    <p className="mt-2 text-sm font-medium text-console-muted">
                                      Today:{' '}
                                      <span className={`font-semibold ${
                                        tester.days[new Date().toISOString().split('T')[0]]?.openTimes?.length > 0
                                          ? 'text-emerald-600'
                                          : 'text-amber-600'
                                      }`}>
                                        {tester.days[new Date().toISOString().split('T')[0]]?.openTimes?.length > 0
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
                                        onClick={() => handleAcceptTester(testerKey)}
                                        className="transition-all duration-300 hover:scale-105 hover:bg-emerald-50 hover:border-emerald-300"
                                      >
                                        <CheckCircle2 className="mr-2 h-4 w-4" />
                                        Accept
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="destructive"
                                        onClick={() => handleRejectTester(testerKey)}
                                        className="transition-all duration-300 hover:scale-105"
                                      >
                                        <XCircle className="mr-2 h-4 w-4" />
                                        Reject
                                      </Button>
                                    </>
                                  )}
                                  {(tester.status === 'accepted' || tester.status === 'active') && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleToggleAppOpened(testerKey)}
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
                              );
                            })}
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
                              // Calculate date for this day
                              const startDate = gig?.startDate ? new Date(gig.startDate) : new Date();
                              const dayDate = new Date(startDate);
                              dayDate.setDate(dayDate.getDate() + day - 1);
                              const dateKey = dayDate.toISOString().split('T')[0];
                              
                              const activeTesters = testers.filter((t: any) => {
                                const dayData = t.days?.[dateKey];
                                return dayData && dayData.openTimes && dayData.openTimes.length > 0;
                              }).length;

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
                                        const dayData = tester.days?.[dateKey];
                                        const hasOpened = dayData && dayData.openTimes && dayData.openTimes.length > 0;
                                        return (
                                          <div
                                            key={tester.id || tester.testerId}
                                            className="flex flex-wrap items-center justify-between rounded-2xl bg-white px-3 py-2 text-sm"
                                          >
                                            <span className="font-medium">{tester.email || tester.testerDetails?.email || 'Unknown'}</span>
                                            <div className="flex flex-wrap items-center gap-4 text-console-muted">
                                              {hasOpened ? (
                                                <>
                                                  <span className="text-[#188038]">✓ Opened</span>
                                                  {dayData.openTimes && (
                                                    <span>{dayData.openTimes.length} open{dayData.openTimes.length !== 1 ? 's' : ''}</span>
                                                  )}
                                                  {dayData.usageDuration && (
                                                    <span>{Math.round(dayData.usageDuration / 60)} min</span>
                                                  )}
                                                  {dayData.heartbeatCount !== undefined && (
                                                    <span>{dayData.heartbeatCount} heartbeats</span>
                                                  )}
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
    <div className="group relative overflow-hidden rounded-2xl border-2 border-console-stroke dark:border-[#1e293b] bg-white dark:bg-[#0f172a] p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#1a73e8]/30 dark:hover:border-[#8ab4f8]/30 hover:bg-[#e8f0fe]/30 dark:hover:bg-[#1e3a5f]/30 hover:shadow-md">
      <div className="absolute inset-0 bg-gradient-to-br from-[#e8f0fe]/0 to-[#e8f0fe]/20 dark:from-[#1e3a5f]/0 dark:to-[#1e3a5f]/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <div className="relative">
        <p className="text-xs font-bold uppercase tracking-wide text-console-muted">{label}</p>
        <p className="mt-3 text-2xl font-bold text-console-ink dark:text-[#f1f5f9] transition-transform duration-300 group-hover:scale-105">{value}</p>
      </div>
    </div>
  );
}

function ActionNotice({ tone, message }: { tone: 'warning' | 'info'; message: string }) {
  const styles =
    tone === 'warning'
      ? 'bg-[#fef7e0] dark:bg-amber-900/30 border-[#fdd663] dark:border-amber-700 text-[#b06c00] dark:text-amber-300'
      : 'bg-console-tint dark:bg-[#1e293b] border-console-stroke dark:border-[#1e293b] text-console-muted';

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




