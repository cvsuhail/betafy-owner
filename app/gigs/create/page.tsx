'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';

import { ConsoleShell } from '@/components/layout/console-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { techStackOptions } from '@/lib/data';
import { useAuth } from '@/components/auth-provider';
import { createGig } from '@/lib/firestore';
import { createDefaultGig, type Gig } from '@/lib/gig-types';

export default function CreateGigPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form state
  const [gigName, setGigName] = useState('');
  const [gigDescription, setGigDescription] = useState('');
  const [techStack, setTechStack] = useState('');
  const [requiredTestersNumber, setRequiredTestersNumber] = useState(12);
  const [gigAmount, setGigAmount] = useState(2499);
  const [appPackageName, setAppPackageName] = useState('');
  const [latestBuild, setLatestBuild] = useState('1.0.0');
  const [invitationLink, setInvitationLink] = useState('');
  const [notes, setNotes] = useState('');

  const handleTechSelect = (tech: string) => {
    setTechStack(tech);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      alert('Please log in to create a gig');
      return;
    }

    if (!gigName || !gigDescription || !techStack || !appPackageName || !invitationLink) {
      alert('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);

    try {
      const defaultGig = createDefaultGig(user.uid);
      const newGig: Partial<Gig> = {
        ...defaultGig,
        gigName,
        gigDescription,
        techStack,
        requiredTestersNumber,
        gigAmount,
        appPackageName,
        latestBuild,
        invitationLink,
        notes: notes || undefined,
        gigStatus: 'draft',
        paymentStatus: 'pending',
      };

      const gigId = await createGig(newGig);
      router.push(`/gigs/${gigId}/payment`);
    } catch (error) {
      console.error('Error creating gig:', error);
      alert('Failed to create gig. Please try again.');
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <ConsoleShell title="Create gig" subtitle="Loading..." activePath="/gigs/create">
        <div className="flex items-center justify-center p-8">
          <p className="text-console-muted">Loading...</p>
        </div>
      </ConsoleShell>
    );
  }

  if (!user) {
    return (
      <ConsoleShell title="Create gig" subtitle="Authentication required" activePath="/gigs/create">
        <div className="flex items-center justify-center p-8">
          <p className="text-console-muted">Please log in to create a gig.</p>
        </div>
      </ConsoleShell>
    );
  }

  return (
    <ConsoleShell
      title="Create gig"
      subtitle="New test track"
      activePath="/gigs/create"
      actions={
        <Button variant="outline" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to dashboard
          </Link>
        </Button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        <Card className="shadow-[0_20px_60px_rgba(60,64,67,0.08)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.5)] border-console-stroke dark:border-[#1e293b] bg-white dark:bg-[#0f172a]">
          <CardHeader className="bg-gradient-to-r from-white to-[#e8f0fe]/20 dark:from-[#0f172a] dark:to-[#1e3a5f]/30">
            <CardTitle className="flex items-center gap-2 text-2xl text-console-ink dark:text-[#f1f5f9]">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1a73e8] dark:bg-[#4285f4] text-white shadow-lg transition-transform duration-300 hover:scale-110">
                <span className="text-lg">+</span>
              </span>
              Set up a new testing gig
            </CardTitle>
            <CardDescription className="mt-2 text-base text-console-muted dark:text-slate-400">Provide release context so testers know what to verify</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6" id="createGigForm">
              <div className="space-y-2">
                <Label htmlFor="gigName" className="text-console-ink dark:text-[#f1f5f9]">Gig name *</Label>
                <Input
                  id="gigName"
                  placeholder="My App 14-Day Test"
                  value={gigName}
                  onChange={e => setGigName(e.target.value)}
                  required
                  className="border-console-stroke dark:border-[#334155] bg-white dark:bg-slate-800/50 text-console-ink dark:text-slate-100 placeholder:text-console-muted dark:placeholder:text-slate-500 focus:ring-[#8ab4f8] dark:focus:ring-blue-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="gigDescription" className="text-console-ink dark:text-[#f1f5f9]">Gig description *</Label>
                <textarea
                  id="gigDescription"
                  className="flex min-h-[140px] w-full rounded-2xl border border-console-stroke dark:border-[#334155] bg-white dark:bg-slate-800/50 px-4 py-3 text-sm text-console-ink dark:text-slate-100 placeholder:text-console-muted dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#8ab4f8] dark:focus:ring-blue-500 transition-all duration-200"
                  placeholder="Testing daily open for Play Store compliance."
                  value={gigDescription}
                  onChange={e => setGigDescription(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-3">
                <Label className="text-console-ink dark:text-[#f1f5f9]">Tech stack *</Label>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {techStackOptions.map(tech => {
                    const isSelected = techStack === tech;
                    const selectTech = () => handleTechSelect(tech);

                    return (
                      <div
                        key={tech}
                        role="button"
                        tabIndex={0}
                        onClick={selectTech}
                        onKeyDown={event => {
                          if (event.key === ' ' || event.key === 'Enter') {
                            event.preventDefault();
                            selectTech();
                          }
                        }}
                        className={`group relative flex items-center justify-between rounded-2xl border-2 px-5 py-4 text-sm font-semibold transition-all duration-300 ${
                          isSelected
                            ? 'border-[#1a73e8] dark:border-[#4285f4] bg-gradient-to-br from-[#e8f0fe] to-[#d2e3fc] dark:from-[#1e3a5f] dark:to-[#1e4a7e] text-[#174ea6] dark:text-[#8ab4f8] shadow-md scale-105'
                            : 'border-console-stroke dark:border-[#334155] text-console-muted dark:text-slate-400 bg-white dark:bg-slate-800/50 hover:border-[#1a73e8]/50 dark:hover:border-[#4285f4]/50 hover:bg-console-tint dark:hover:bg-slate-700/50 hover:scale-[1.02]'
                        }`}
                        aria-pressed={isSelected}
                      >
                        <span className="transition-transform duration-300 group-hover:translate-x-1">{tech}</span>
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-all duration-300 ${
                            isSelected
                              ? 'border-[#1a73e8] dark:border-[#4285f4] bg-[#1a73e8] dark:bg-[#4285f4] text-white shadow-md scale-110'
                              : 'border-console-stroke dark:border-[#334155] text-transparent group-hover:border-[#1a73e8]/50 dark:group-hover:border-[#4285f4]/50'
                          }`}
                          aria-hidden="true"
                        >
                          <Check className="h-4 w-4" />
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="requiredTesters" className="text-console-ink dark:text-[#f1f5f9]">Required testers number *</Label>
                  <div className="flex items-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-12 w-12 rounded-full border-2 px-0 text-lg font-bold transition-all duration-300 hover:scale-110 hover:bg-[#e8f0fe] dark:hover:bg-[#1e3a5f] hover:border-[#1a73e8] dark:hover:border-[#4285f4] border-console-stroke dark:border-[#334155]"
                      onClick={() => {
                        const next = Math.max(12, requiredTestersNumber - 1);
                        const extraTesters = next - 12;
                        setRequiredTestersNumber(next);
                        setGigAmount(2499 + extraTesters * 149);
                      }}
                    >
                      −
                    </Button>
                    <Input
                      id="requiredTesters"
                      type="number"
                      className="h-12 text-center text-lg font-bold border-2 border-console-stroke dark:border-[#334155] bg-white dark:bg-slate-800/50 text-console-ink dark:text-slate-100"
                      value={requiredTestersNumber}
                      readOnly
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="h-12 w-12 rounded-full border-2 px-0 text-lg font-bold transition-all duration-300 hover:scale-110 hover:bg-[#e8f0fe] dark:hover:bg-[#1e3a5f] hover:border-[#1a73e8] dark:hover:border-[#4285f4] border-console-stroke dark:border-[#334155]"
                      onClick={() => {
                        const next = Math.min(30, requiredTestersNumber + 1);
                        const extraTesters = next - 12;
                        setRequiredTestersNumber(next);
                        setGigAmount(2499 + extraTesters * 149);
                      }}
                    >
                      +
                    </Button>
                  </div>
                  <p className="text-xs text-console-muted dark:text-slate-400">12-30 testers allowed</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gigAmount" className="text-console-ink dark:text-[#f1f5f9]">Gig amount ($) *</Label>
                  <Input
                    id="gigAmount"
                    type="number"
                    value={gigAmount}
                    readOnly
                    className="border-console-stroke dark:border-[#334155] bg-white dark:bg-slate-800/50 text-console-ink dark:text-slate-100"
                  />
                  <p className="text-xs text-console-muted dark:text-slate-400">
                    Auto-calculated: $2499 for 12 testers, +$149 for each additional tester.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="appPackageName" className="text-console-ink dark:text-[#f1f5f9]">App package name *</Label>
                  <Input
                    id="appPackageName"
                    placeholder="com.example.app"
                    value={appPackageName}
                    onChange={e => setAppPackageName(e.target.value)}
                    required
                    className="border-console-stroke dark:border-[#334155] bg-white dark:bg-slate-800/50 text-console-ink dark:text-slate-100 placeholder:text-console-muted dark:placeholder:text-slate-500 focus:ring-[#8ab4f8] dark:focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="latestBuild" className="text-console-ink dark:text-[#f1f5f9]">Latest build *</Label>
                  <Input
                    id="latestBuild"
                    placeholder="1.0.6"
                    value={latestBuild}
                    onChange={e => setLatestBuild(e.target.value)}
                    required
                    className="border-console-stroke dark:border-[#334155] bg-white dark:bg-slate-800/50 text-console-ink dark:text-slate-100 placeholder:text-console-muted dark:placeholder:text-slate-500 focus:ring-[#8ab4f8] dark:focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="invitationLink" className="text-console-ink dark:text-[#f1f5f9]">App invite link *</Label>
                <Input
                  id="invitationLink"
                  placeholder="https://play.google.com/apps/testing/your.app.package"
                  value={invitationLink}
                  onChange={e => setInvitationLink(e.target.value)}
                  required
                  className="border-console-stroke dark:border-[#334155] bg-white dark:bg-slate-800/50 text-console-ink dark:text-slate-100 placeholder:text-console-muted dark:placeholder:text-slate-500 focus:ring-[#8ab4f8] dark:focus:ring-blue-500"
                />
                <p className="text-xs text-console-muted dark:text-slate-400">
                  Paste the web invite URL only. Android in-app invite links won&apos;t be visible to testers added from the web console.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes" className="text-console-ink dark:text-[#f1f5f9]">Notes</Label>
                <textarea
                  id="notes"
                  className="flex min-h-[100px] w-full rounded-2xl border border-console-stroke dark:border-[#334155] bg-white dark:bg-slate-800/50 px-4 py-3 text-sm text-console-ink dark:text-slate-100 placeholder:text-console-muted dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#8ab4f8] dark:focus:ring-blue-500 transition-all duration-200"
                  placeholder="Testers require minimum 10-min usage daily."
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Button type="button" variant="outline" className="flex-1" asChild>
                  <Link href="/dashboard">Cancel</Link>
                </Button>
                <Button type="submit" className="flex-1" disabled={isSubmitting}>
                  {isSubmitting ? 'Creating...' : 'Continue to payment'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="shadow-[0_20px_60px_rgba(60,64,67,0.08)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.5)] border-console-stroke dark:border-[#1e293b] bg-white dark:bg-[#0f172a]">
          <CardHeader className="bg-gradient-to-r from-white to-[#e8f0fe]/20 dark:from-[#0f172a] dark:to-[#1e3a5f]/30">
            <CardTitle className="flex items-center gap-2 text-console-ink dark:text-[#f1f5f9]">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a73e8] dark:bg-[#4285f4] text-white text-sm shadow-md">ℹ</span>
              Console guidance
            </CardTitle>
            <CardDescription className="text-console-muted dark:text-slate-400">Checklist before launching a testing gig</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-console-muted dark:text-slate-400">
            <ChecklistItem title="Define success metrics" description="Share what testers should validate (sign-in, payments, performance)." />
            <ChecklistItem title="Upload artifacts" description="Prepare install packages, screenshots, or demo videos for testers." />
            <ChecklistItem title="Align on payouts" description="Ensure payment amount covers the entire 14-day tester engagement." />
            <div className="rounded-2xl border-2 border-[#1a73e8]/20 dark:border-[#4285f4]/30 bg-gradient-to-br from-[#e8f0fe] to-[#d2e3fc] dark:from-[#1e3a5f] dark:to-[#1e4a7e] p-4 shadow-sm">
              <p className="font-semibold text-console-ink dark:text-[#f1f5f9]">
                💡 Tip: gigs move faster when descriptions highlight critical journeys and edge cases.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </ConsoleShell>
  );
}
function ChecklistItem({ title, description }: { title: string; description: string }) {
  return (
    <div className="group rounded-2xl border-2 border-console-stroke dark:border-[#334155] bg-white dark:bg-slate-800/50 p-4 transition-all duration-300 hover:border-[#1a73e8]/30 dark:hover:border-[#4285f4]/30 hover:bg-[#e8f0fe]/30 dark:hover:bg-[#1e3a5f]/30 hover:shadow-md">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e8f0fe] dark:bg-[#1e3a5f] text-[#1a73e8] dark:text-[#8ab4f8] transition-transform duration-300 group-hover:scale-110">
          <Check className="h-4 w-4" />
        </div>
        <div>
          <p className="font-bold text-console-ink dark:text-[#f1f5f9] transition-colors duration-300 group-hover:text-[#1a73e8] dark:group-hover:text-[#8ab4f8]">{title}</p>
          <p className="mt-1 text-sm text-console-muted dark:text-slate-400">{description}</p>
        </div>
      </div>
    </div>
  );
}


