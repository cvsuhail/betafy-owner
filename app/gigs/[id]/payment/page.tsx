'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, CreditCard } from 'lucide-react';

import { ConsoleShell } from '@/components/layout/console-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getGigById, updateGig } from '@/lib/firestore';

export default function PaymentPage() {
  const router = useRouter();
  const params = useParams();
  const gigId = params.id as string;
  const [gig, setGig] = useState<any>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    const loadGig = async () => {
      try {
        const foundGig = await getGigById(gigId);
        if (!foundGig) {
          router.push('/dashboard');
          return;
        }
        setGig(foundGig);
      } catch (error) {
        console.error('Error loading gig:', error);
        router.push('/dashboard');
      }
    };
    loadGig();
  }, [gigId, router]);

  const handlePayment = async () => {
    setIsProcessing(true);
    // Simulate payment processing
    setTimeout(async () => {
      try {
        await updateGig(gigId, {
          paymentStatus: 'paid',
          gigStatus: 'active',
        });
        setPaymentSuccess(true);
      } catch (error) {
        console.error('Error processing payment:', error);
        alert('Failed to process payment. Please try again.');
      } finally {
        setIsProcessing(false);
      }
    }, 1500);
  };

  if (!gig) {
    return null;
  }

  if (paymentSuccess) {
    return (
      <ConsoleShell
        title="Payment success"
        subtitle="Billing"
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
        <Card className="max-w-xl">
          <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1e8e3e] text-white">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-console-ink">Payment successful</h2>
              <p className="text-sm text-console-muted">
                Your gig is now active. Testers can start joining immediately.
              </p>
            </div>
            <Button asChild>
              <Link href={`/gigs/${gigId}`}>View gig details</Link>
            </Button>
          </CardContent>
        </Card>
      </ConsoleShell>
    );
  }

  return (
    <ConsoleShell
      title="Complete payment"
      subtitle="Billing"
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
            <CardTitle>Review and confirm</CardTitle>
            <CardDescription>Simulate payment to activate your testing gig</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="rounded-2xl border border-console-stroke bg-console-tint p-4">
              <h3 className="text-lg font-semibold text-console-ink">{gig.gigName || gig.title}</h3>
              <p className="text-sm text-console-muted">{gig.gigDescription || gig.description}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {gig.techStack ? (
                  <Badge variant="secondary">{gig.techStack}</Badge>
                ) : (
                  Array.isArray(gig.techStack) &&
                  gig.techStack.map((tech: string) => (
                    <Badge key={tech} variant="secondary">
                      {tech}
                    </Badge>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-console-stroke p-4">
              <SummaryRow
                label="Required testers"
                value={(gig.requiredTestersNumber || gig.requiredTesters || 0).toString()}
              />
              <SummaryRow label="Payment amount" value={`$${gig.gigAmount || gig.paymentAmount || 0}`} />
              <div className="flex items-center justify-between border-t border-console-stroke pt-3 text-lg font-semibold text-console-ink">
                <span>Total</span>
                <span className="text-[#1a73e8]">${gig.gigAmount || gig.paymentAmount || 0}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-console-stroke bg-white p-4">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-console-tint p-2">
                  <CreditCard className="h-5 w-5 text-[#1a73e8]" />
                </div>
                <div>
                  <h4 className="font-semibold text-console-ink">Demo payment</h4>
                  <p className="text-sm text-console-muted">
                    This is a sandbox workflow. Select &quot;Pay now&quot; to simulate a successful payment and unlock the gig.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Button type="button" variant="outline" className="flex-1" asChild>
                <Link href="/dashboard">Cancel</Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                asChild
              >
                <Link href={`/gigs/${gigId}`}>Continue without payment</Link>
              </Button>
              <Button onClick={handlePayment} className="flex-1" disabled={isProcessing}>
                <CreditCard className="mr-2 h-4 w-4" />
                {isProcessing ? 'Processing...' : 'Pay now'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>What happens next</CardTitle>
            <CardDescription>Billing and release readiness checklist</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-console-muted">
            <p className="rounded-2xl border border-console-stroke bg-console-tint p-3 text-console-ink">
              Payment activates the gig and moves it into the recruiting state so testers can join immediately.
            </p>
            <SummaryRow label="Gig status" value="Active (recruiting)" />
            {gig.invitationLink && <SummaryRow label="Invitation link" value={gig.invitationLink} compact />}
          </CardContent>
        </Card>
      </div>
    </ConsoleShell>
  );
}

function SummaryRow({ label, value, compact = false }: { label: string; value: string; compact?: boolean }) {
  return (
    <div className={`flex flex-col gap-1 ${compact ? '' : 'text-base'}`}>
      <span className="text-xs font-semibold uppercase tracking-wide text-console-muted">{label}</span>
      <span className="text-console-ink">{value}</span>
    </div>
  );
}

