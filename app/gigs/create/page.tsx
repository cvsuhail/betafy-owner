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
import { Gig, loadGigs, saveGigs, techStackOptions } from '@/lib/data';

export default function CreateGigPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTech, setSelectedTech] = useState<string[]>([]);
  const [requiredTesters, setRequiredTesters] = useState(12);
  const [paymentAmount, setPaymentAmount] = useState(1000);

  const handleTechToggle = (tech: string) => {
    setSelectedTech(prev =>
      prev.includes(tech)
        ? prev.filter(t => t !== tech)
        : [...prev, tech]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || selectedTech.length === 0) {
      alert('Please fill in all required fields');
      return;
    }

    const gigs = loadGigs();
    const newGig: Gig = {
      id: Date.now().toString(),
      title,
      description,
      techStack: selectedTech,
      status: 'inactive',
      paymentStatus: 'pending',
      requiredTesters,
      currentTesters: 0,
      testers: [],
      invitationLink: `https://betafy.app/invite/${Math.random().toString(36).substring(7)}`,
      createdAt: new Date().toISOString(),
      paymentAmount,
    };

    gigs.unshift(newGig);
    saveGigs(gigs);
    router.push(`/gigs/${newGig.id}/payment`);
  };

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
        <Card>
          <CardHeader>
            <CardTitle>Set up a new testing gig</CardTitle>
            <CardDescription>Provide release context so testers know what to verify</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6" id="createGigForm">
              <div className="space-y-2">
                <Label htmlFor="title">Gig title *</Label>
                <Input
                  id="title"
                  placeholder="E-commerce mobile release"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <textarea
                  id="description"
                  className="flex min-h-[140px] w-full rounded-2xl border border-console-stroke bg-white px-4 py-3 text-sm text-console-ink placeholder:text-console-muted focus:outline-none focus:ring-2 focus:ring-[#8ab4f8]"
                  placeholder="Describe your app and the key flows you want testers to validate..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-3">
                <Label>App tech stack *</Label>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {techStackOptions.map(tech => {
                    const isSelected = selectedTech.includes(tech);
                    const toggleTech = () => handleTechToggle(tech);

                    return (
                      <div
                        key={tech}
                        role="button"
                        tabIndex={0}
                        onClick={toggleTech}
                        onKeyDown={event => {
                          if (event.key === ' ' || event.key === 'Enter') {
                            event.preventDefault();
                            toggleTech();
                          }
                        }}
                        className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-medium transition ${
                          isSelected
                            ? 'border-[#1a73e8] bg-[#e8f0fe] text-[#174ea6]'
                            : 'border-console-stroke text-console-muted hover:bg-console-tint'
                        }`}
                        aria-pressed={isSelected}
                      >
                        {tech}
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-sm border ${
                            isSelected
                              ? 'border-[#1a73e8] bg-[#1a73e8] text-white'
                              : 'border-console-stroke text-transparent'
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
                  <Label htmlFor="testers">Required testers</Label>
                  <Input
                    id="testers"
                    type="number"
                    min={12}
                    max={15}
                    value={requiredTesters}
                    onChange={e => setRequiredTesters(parseInt(e.target.value) || 12)}
                  />
                  <p className="text-xs text-console-muted">12-15 testers required</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="amount">Payment amount ($)</Label>
                  <Input
                    id="amount"
                    type="number"
                    min={100}
                    value={paymentAmount}
                    onChange={e => setPaymentAmount(parseInt(e.target.value) || 1000)}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Button type="button" variant="outline" className="flex-1" asChild>
                  <Link href="/dashboard">Cancel</Link>
                </Button>
                <Button type="submit" className="flex-1">
                  Continue to payment
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Console guidance</CardTitle>
            <CardDescription>Checklist before launching a testing gig</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-console-muted">
            <ChecklistItem title="Define success metrics" description="Share what testers should validate (sign-in, payments, performance)." />
            <ChecklistItem title="Upload artifacts" description="Prepare install packages, screenshots, or demo videos for testers." />
            <ChecklistItem title="Align on payouts" description="Ensure payment amount covers the entire 14-day tester engagement." />
            <p className="rounded-2xl border border-console-stroke bg-console-tint p-4 text-console-ink">
              Tip: gigs move faster when descriptions highlight critical journeys and edge cases.
            </p>
          </CardContent>
        </Card>
      </div>
    </ConsoleShell>
  );
}

function ChecklistItem({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-console-stroke p-3">
      <p className="font-semibold text-console-ink">{title}</p>
      <p className="text-console-muted">{description}</p>
    </div>
  );
}

