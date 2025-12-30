'use client';

import { ConsoleShell } from '@/components/layout/console-shell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Rocket, Users, ShieldCheck, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';

export default function IntroductionPage() {
  return (
    <ConsoleShell
      title="Introduction"
      subtitle="Welcome to Betafy"
      activePath="/introduction"
    >
      <div className="space-y-8">
        {/* Hero Section */}
        <Card className="border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-blue-950/30 dark:via-[#0f172a] dark:to-purple-950/30 shadow-xl">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-lg">
                <Rocket className="h-7 w-7" />
              </div>
              <div>
                <CardTitle className="text-3xl font-bold text-gray-900 dark:text-[#f1f5f9]">
                  Welcome to Betafy
                </CardTitle>
                <CardDescription className="text-base mt-1">
                  Ship confidently with curated testers
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 dark:text-[#94a3b8] text-lg leading-relaxed">
              Betafy pairs your roadmap with vetted product-minded testers who record real usage,
              uncover friction, and loop insights back into your design sprints.
            </p>
          </CardContent>
        </Card>

        {/* Key Features */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 mb-3">
                <Users className="h-6 w-6" />
              </div>
              <CardTitle>Curated Testers</CardTitle>
              <CardDescription>
                Match with the exact device profiles you need from a pool of 50k+ testers
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 mb-3">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <CardTitle>Quality Signals</CardTitle>
              <CardDescription>
                See Play-Console style QA signals, payment health, and tester streaks
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 mb-3">
                <Sparkles className="h-6 w-6" />
              </div>
              <CardTitle>Team Collaboration</CardTitle>
              <CardDescription>
                Invite teammates to co-manage gigs, invoices, and release notes
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* What You Can Do */}
        <Card className="shadow-lg border-2 border-green-100 dark:border-green-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
              What You Can Do
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                'Create testing gigs for your app releases',
                'Match with testers based on device profiles',
                'Track tester activity and engagement',
                'Monitor payment status and compliance',
                'Get insights into app quality and usage',
                'Manage your team and workspace settings',
              ].map((item, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <p className="text-gray-700 dark:text-[#94a3b8]">{item}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Next Steps */}
        <Card className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30 border-2 border-blue-200 dark:border-blue-800">
          <CardHeader>
            <CardTitle className="text-2xl">Ready to Get Started?</CardTitle>
            <CardDescription className="text-base">
              Explore the platform and learn how to make the most of Betafy
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Badge className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700 px-4 py-2 text-sm">
                <ArrowRight className="mr-2 h-4 w-4" />
                How It Works
              </Badge>
              <Badge className="bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700 px-4 py-2 text-sm">
                <ArrowRight className="mr-2 h-4 w-4" />
                SDK Integration
              </Badge>
              <Badge className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-300 dark:border-green-700 px-4 py-2 text-sm">
                <ArrowRight className="mr-2 h-4 w-4" />
                What You Get
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </ConsoleShell>
  );
}

