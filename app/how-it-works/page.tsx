'use client';

import { ConsoleShell } from '@/components/layout/console-shell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Rocket, 
  Code, 
  Users, 
  CheckCircle2, 
  ArrowRight, 
  PlayCircle,
  Smartphone,
  BarChart3,
  CreditCard,
  FileText
} from 'lucide-react';

export default function HowItWorksPage() {
  const steps = [
    {
      number: 1,
      title: 'Integrate SDK',
      description: 'Add the Betafy SDK to your Flutter app in just 3 simple steps',
      icon: Code,
      color: 'blue',
      details: [
        'Add dependency to pubspec.yaml',
        'Initialize Firebase (if not already done)',
        'Wrap your app with AppReadyWrapperSimple',
      ],
    },
    {
      number: 2,
      title: 'Create a Gig',
      description: 'Set up a testing gig for your app release',
      icon: FileText,
      color: 'purple',
      details: [
        'Define app details and requirements',
        'Set device profile requirements',
        'Configure payment and tester count',
      ],
    },
    {
      number: 3,
      title: 'Testers Join',
      description: 'Vetted testers claim your gig and install your app',
      icon: Users,
      color: 'green',
      details: [
        'Testers see your gig in their feed',
        'They claim using a unique code',
        'SDK automatically tracks their activity',
      ],
    },
    {
      number: 4,
      title: 'Track Activity',
      description: 'Monitor tester engagement and app usage in real-time',
      icon: BarChart3,
      color: 'orange',
      details: [
        'View heartbeat signals from testers',
        'See usage streaks and engagement',
        'Monitor compliance and quality metrics',
      ],
    },
    {
      number: 5,
      title: 'Get Insights',
      description: 'Receive comprehensive reports and analytics',
      icon: Smartphone,
      color: 'indigo',
      details: [
        'Quality signals and QA metrics',
        'Tester behavior analysis',
        'Payment status and compliance',
      ],
    },
    {
      number: 6,
      title: 'Process Payments',
      description: 'Automatically handle tester payments',
      icon: CreditCard,
      color: 'pink',
      details: [
        'Payments processed per gig',
        'Track payment history',
        'Handle refunds if needed',
      ],
    },
  ];

  const colorClasses = {
    blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800',
    purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800',
    green: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800',
    orange: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800',
    indigo: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800',
    pink: 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 border-pink-200 dark:border-pink-800',
  };

  return (
    <ConsoleShell
      title="How It Works"
      subtitle="Step-by-step guide"
      activePath="/how-it-works"
    >
      <div className="space-y-8">
        {/* Hero Section */}
        <Card className="border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-blue-950/30 dark:via-[#0f172a] dark:to-purple-950/30 shadow-xl">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-lg">
                <PlayCircle className="h-7 w-7" />
              </div>
              <div>
                <CardTitle className="text-3xl font-bold text-gray-900 dark:text-[#f1f5f9]">
                  How Betafy Works
                </CardTitle>
                <CardDescription className="text-base mt-1">
                  A simple 6-step process to get quality feedback from real testers
                </CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Steps */}
        <div className="space-y-6">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const colorClass = colorClasses[step.color as keyof typeof colorClasses];
            
            return (
              <Card key={step.number} className={`shadow-lg border-2 ${colorClass.split(' ')[2]} hover:shadow-xl transition-all`}>
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <div className={`flex h-16 w-16 items-center justify-center rounded-2xl ${colorClass.split(' ')[0]} ${colorClass.split(' ')[1]} shadow-md flex-shrink-0`}>
                      <Icon className="h-8 w-8" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge className={`${colorClass.split(' ')[0]} ${colorClass.split(' ')[1]} border-0 px-3 py-1`}>
                          Step {step.number}
                        </Badge>
                        <CardTitle className="text-2xl">{step.title}</CardTitle>
                      </div>
                      <CardDescription className="text-base mb-4">
                        {step.description}
                      </CardDescription>
                      <div className="space-y-2">
                        {step.details.map((detail, detailIndex) => (
                          <div key={detailIndex} className="flex items-start gap-2">
                            <CheckCircle2 className={`h-5 w-5 ${colorClass.split(' ')[1]} flex-shrink-0 mt-0.5`} />
                            <p className="text-gray-700 dark:text-[#94a3b8]">{detail}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            );
          })}
        </div>

        {/* Flow Diagram */}
        <Card className="shadow-lg border-2 border-indigo-200 dark:border-indigo-800 bg-gradient-to-br from-indigo-50 to-white dark:from-indigo-950/30 dark:to-[#0f172a]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Rocket className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              The Complete Flow
            </CardTitle>
            <CardDescription>
              From integration to insights - see how everything connects
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center justify-center gap-4 py-6">
              {steps.map((step, index) => (
                <div key={step.number} className="flex items-center gap-4">
                  <div className="flex flex-col items-center gap-2">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${colorClasses[step.color as keyof typeof colorClasses].split(' ')[0]} ${colorClasses[step.color as keyof typeof colorClasses].split(' ')[1]} shadow-md`}>
                      <span className="font-bold text-lg">{step.number}</span>
                    </div>
                    <p className="text-xs font-semibold text-center max-w-[80px] text-gray-700 dark:text-[#94a3b8]">
                      {step.title}
                    </p>
                  </div>
                  {index < steps.length - 1 && (
                    <ArrowRight className="h-5 w-5 text-gray-400 dark:text-slate-500 flex-shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* CTA */}
        <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border-2 border-green-200 dark:border-green-800">
          <CardContent className="p-6 text-center">
            <div className="flex items-center justify-center gap-3 mb-3">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
              <h3 className="text-2xl font-bold text-gray-900 dark:text-[#f1f5f9]">Ready to Start?</h3>
            </div>
            <p className="text-gray-700 dark:text-[#94a3b8] mb-4">
              Follow the steps above and you'll be getting quality feedback in no time!
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Badge className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-300 dark:border-green-700 px-4 py-2">
                <Rocket className="mr-2 h-4 w-4" />
                Start Integration
              </Badge>
              <Badge className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700 px-4 py-2">
                <FileText className="mr-2 h-4 w-4" />
                View Documentation
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </ConsoleShell>
  );
}

