'use client';

import { ConsoleShell } from '@/components/layout/console-shell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Gift, 
  CheckCircle2, 
  BarChart3,
  ShieldCheck,
  Users,
  Smartphone,
  CreditCard,
  FileText,
  Zap,
  Target,
  TrendingUp
} from 'lucide-react';

export default function WhatYouGetPage() {
  const features = [
    {
      icon: Users,
      title: 'Curated Tester Pool',
      description: 'Access to 50,000+ vetted testers with diverse device profiles',
      benefits: [
        'Match with exact device requirements',
        'Quality-vetted testers only',
        'Diverse user base for comprehensive testing',
      ],
      color: 'blue',
    },
    {
      icon: BarChart3,
      title: 'Real-Time Analytics',
      description: 'Get Play-Console style QA signals and insights',
      benefits: [
        'Live heartbeat tracking',
        'Usage streaks and engagement metrics',
        'Quality signals and compliance monitoring',
      ],
      color: 'purple',
    },
    {
      icon: ShieldCheck,
      title: 'Quality Assurance',
      description: 'Comprehensive QA signals and compliance tracking',
      benefits: [
        'Payment health monitoring',
        'Tester behavior analysis',
        'Cheating detection and flags',
      ],
      color: 'green',
    },
    {
      icon: Smartphone,
      title: 'Device Coverage',
      description: 'Test across multiple device profiles and configurations',
      benefits: [
        'Android and iOS support',
        'Various screen sizes and OS versions',
        'Real device testing environment',
      ],
      color: 'orange',
    },
    {
      icon: CreditCard,
      title: 'Payment Management',
      description: 'Automated payment processing and tracking',
      benefits: [
        'Per-gig payment handling',
        'Payment history and status',
        'Refund management',
      ],
      color: 'indigo',
    },
    {
      icon: FileText,
      title: 'Team Collaboration',
      description: 'Invite teammates and manage gigs together',
      benefits: [
        'Co-manage gigs and invoices',
        'Shared workspace access',
        'Release notes and documentation',
      ],
      color: 'pink',
    },
  ];

  const colorClasses = {
    blue: {
      bg: 'bg-blue-100 dark:bg-blue-900/30',
      text: 'text-blue-600 dark:text-blue-400',
      border: 'border-blue-200 dark:border-blue-800',
    },
    purple: {
      bg: 'bg-purple-100 dark:bg-purple-900/30',
      text: 'text-purple-600 dark:text-purple-400',
      border: 'border-purple-200 dark:border-purple-800',
    },
    green: {
      bg: 'bg-green-100 dark:bg-green-900/30',
      text: 'text-green-600 dark:text-green-400',
      border: 'border-green-200 dark:border-green-800',
    },
    orange: {
      bg: 'bg-orange-100 dark:bg-orange-900/30',
      text: 'text-orange-600 dark:text-orange-400',
      border: 'border-orange-200 dark:border-orange-800',
    },
    indigo: {
      bg: 'bg-indigo-100 dark:bg-indigo-900/30',
      text: 'text-indigo-600 dark:text-indigo-400',
      border: 'border-indigo-200 dark:border-indigo-800',
    },
    pink: {
      bg: 'bg-pink-100 dark:bg-pink-900/30',
      text: 'text-pink-600 dark:text-pink-400',
      border: 'border-pink-200 dark:border-pink-800',
    },
  };

  const advantages = [
    {
      icon: Zap,
      title: 'Fast Integration',
      description: 'Get started in just 3 simple steps',
    },
    {
      icon: Target,
      title: 'Precise Matching',
      description: 'Find testers that match your exact requirements',
    },
    {
      icon: TrendingUp,
      title: 'Better Quality',
      description: 'Get real feedback from real users',
    },
  ];

  return (
    <ConsoleShell
      title="What You Get"
      subtitle="Features & Benefits"
      activePath="/what-you-get"
    >
      <div className="space-y-8">
        {/* Hero Section */}
        <Card className="border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-blue-950/30 dark:via-[#0f172a] dark:to-purple-950/30 shadow-xl">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-lg">
                <Gift className="h-7 w-7" />
              </div>
              <div>
                <CardTitle className="text-3xl font-bold text-gray-900 dark:text-[#f1f5f9]">
                  What You Get with Betafy
                </CardTitle>
                <CardDescription className="text-base mt-1">
                  Comprehensive features to help you ship better apps
                </CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Key Advantages */}
        <div className="grid md:grid-cols-3 gap-6">
          {advantages.map((advantage, index) => {
            const Icon = advantage.icon;
            return (
              <Card key={index} className="shadow-lg hover:shadow-xl transition-shadow border-2 border-blue-100 dark:border-blue-800">
                <CardHeader>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-md mb-3">
                    <Icon className="h-6 w-6" />
                  </div>
                  <CardTitle>{advantage.title}</CardTitle>
                  <CardDescription>{advantage.description}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>

        {/* Features Grid */}
        <div className="space-y-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            const colors = colorClasses[feature.color as keyof typeof colorClasses];
            
            return (
              <Card key={index} className={`shadow-lg border-2 ${colors.border} hover:shadow-xl transition-all`}>
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <div className={`flex h-16 w-16 items-center justify-center rounded-2xl ${colors.bg} ${colors.text} shadow-md flex-shrink-0`}>
                      <Icon className="h-8 w-8" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-2xl mb-2">{feature.title}</CardTitle>
                      <CardDescription className="text-base mb-4">
                        {feature.description}
                      </CardDescription>
                      <div className="space-y-2">
                        {feature.benefits.map((benefit, benefitIndex) => (
                          <div key={benefitIndex} className="flex items-start gap-2">
                            <CheckCircle2 className={`h-5 w-5 ${colors.text} flex-shrink-0 mt-0.5`} />
                            <p className="text-gray-700 dark:text-[#94a3b8]">{benefit}</p>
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

        {/* Summary */}
        <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border-2 border-green-200 dark:border-green-800 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
              Complete Solution
            </CardTitle>
            <CardDescription>
              Everything you need to get quality feedback from real testers
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="font-semibold text-gray-900 dark:text-[#f1f5f9]">Included Features:</p>
                <ul className="space-y-1 text-sm text-gray-700 dark:text-[#94a3b8]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                    SDK Integration
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                    Tester Management
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                    Analytics Dashboard
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                    Payment Processing
                  </li>
                </ul>
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-gray-900 dark:text-[#f1f5f9]">Benefits:</p>
                <ul className="space-y-1 text-sm text-gray-700 dark:text-[#94a3b8]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                    Save Time & Resources
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                    Better App Quality
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                    Real User Feedback
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                    Scalable Solution
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </ConsoleShell>
  );
}

