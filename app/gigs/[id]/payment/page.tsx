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
        <Card className="max-w-xl mx-auto shadow-[0_20px_60px_rgba(60,64,67,0.08)]">
          <CardContent className="flex flex-col items-center gap-6 py-12 text-center">
            <div className="relative">
              <div className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-20" />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg">
                <CheckCircle2 className="h-10 w-10" />
              </div>
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-console-ink">Payment successful</h2>
              <p className="text-base text-console-muted">
                Your gig is now active. Testers can start joining immediately.
              </p>
            </div>
            <Button size="lg" className="mt-4" asChild>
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
        <Card className="shadow-[0_20px_60px_rgba(60,64,67,0.08)]">
          <CardHeader className="bg-gradient-to-r from-white to-[#e8f0fe]/20">
            <CardTitle className="flex items-center gap-2 text-2xl">
              <CreditCard className="h-6 w-6 text-[#1a73e8]" />
              Review and confirm
            </CardTitle>
            <CardDescription className="mt-2 text-base">Simulate payment to activate your testing gig</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="rounded-2xl border-2 border-console-stroke bg-gradient-to-br from-[#e8f0fe] to-[#d2e3fc] p-5 shadow-sm">
              <h3 className="text-xl font-bold text-console-ink">{gig.gigName || gig.title}</h3>
              <p className="mt-2 text-sm font-medium text-console-muted">{gig.gigDescription || gig.description}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {gig.techStack ? (
                  <Badge variant="secondary" className="rounded-full px-3 py-1 font-semibold">{gig.techStack}</Badge>
                ) : (
                  Array.isArray(gig.techStack) &&
                  gig.techStack.map((tech: string) => (
                    <Badge key={tech} variant="secondary" className="rounded-full px-3 py-1 font-semibold">
                      {tech}
                    </Badge>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-4 rounded-2xl border-2 border-console-stroke bg-white p-5 shadow-sm">
              <SummaryRow
                label="Required testers"
                value={(gig.requiredTestersNumber || gig.requiredTesters || 0).toString()}
              />
              <SummaryRow label="Payment amount" value={`$${gig.gigAmount || gig.paymentAmount || 0}`} />
              <div className="flex items-center justify-between border-t-2 border-console-stroke bg-gradient-to-r from-[#e8f0fe] to-transparent pt-4 text-xl font-bold text-console-ink">
                <span>Total</span>
                <span className="text-2xl text-[#1a73e8]">${gig.gigAmount || gig.paymentAmount || 0}</span>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-[#1a73e8]/20 bg-gradient-to-br from-[#e8f0fe] to-[#d2e3fc] p-5 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1a73e8] text-white shadow-md">
                  <CreditCard className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-bold text-console-ink">Demo payment</h4>
                  <p className="mt-1 text-sm font-medium text-console-muted">
                    This is a sandbox workflow. Select &quot;Pay now&quot; to simulate a successful payment and unlock the gig.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Button type="button" variant="outline" className="flex-1 transition-all duration-300 hover:scale-105" asChild>
                <Link href="/dashboard">Cancel</Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="flex-1 transition-all duration-300 hover:scale-105"
                asChild
              >
                <Link href={`/gigs/${gigId}`}>Continue without payment</Link>
              </Button>
              <Button onClick={handlePayment} className="flex-1 transition-all duration-300 hover:scale-105 hover:shadow-lg" disabled={isProcessing} size="lg">
                <CreditCard className="mr-2 h-4 w-4" />
                {isProcessing ? 'Processing...' : 'Pay now'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-[0_20px_60px_rgba(60,64,67,0.08)]">
          <CardHeader className="bg-gradient-to-r from-white to-[#e8f0fe]/20">
            <CardTitle className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a73e8] text-white text-sm">→</span>
              What happens next
            </CardTitle>
            <CardDescription>Billing and release readiness checklist</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-console-muted">
            <div className="rounded-2xl border-2 border-[#1a73e8]/20 bg-gradient-to-br from-[#e8f0fe] to-[#d2e3fc] p-4 shadow-sm">
              <p className="font-semibold text-console-ink">
                Payment activates the gig and moves it into the recruiting state so testers can join immediately.
              </p>
            </div>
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
    <div className={`group rounded-2xl border border-console-stroke bg-white p-4 transition-all duration-300 hover:border-[#1a73e8]/30 hover:bg-[#e8f0fe]/30 hover:shadow-sm ${compact ? '' : 'text-base'}`}>
      <span className="text-xs font-bold uppercase tracking-wide text-console-muted">{label}</span>
      <span className="mt-1 block font-semibold text-console-ink transition-colors duration-300 group-hover:text-[#1a73e8]">{value}</span>
    </div>
  );
}

