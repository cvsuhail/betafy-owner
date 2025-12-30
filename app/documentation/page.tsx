'use client';

import { ConsoleShell } from '@/components/layout/console-shell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  BookOpen, 
  Code, 
  FileText, 
  ExternalLink,
  ArrowRight,
  CheckCircle2,
  Rocket,
  Settings,
  Users,
  CreditCard
} from 'lucide-react';
import Link from 'next/link';

export default function DocumentationPage() {
  const docs = [
    {
      category: 'Getting Started',
      icon: Rocket,
      color: 'blue',
      items: [
        {
          title: 'Introduction',
          description: 'Welcome to Betafy and platform overview',
          href: '/introduction',
          badge: 'New',
        },
        {
          title: 'How It Works',
          description: 'Step-by-step guide to using Betafy',
          href: '/how-it-works',
        },
        {
          title: 'What You Get',
          description: 'Features and benefits overview',
          href: '/what-you-get',
        },
      ],
    },
    {
      category: 'Integration',
      icon: Code,
      color: 'purple',
      items: [
        {
          title: 'SDK Integration',
          description: 'Flutter SDK setup and integration guide',
          href: '/sdk-integration',
          badge: 'Essential',
        },
        {
          title: 'Firebase Setup',
          description: 'Configure Firebase for your app',
          href: '#',
          external: true,
        },
        {
          title: 'API Reference',
          description: 'Complete API documentation',
          href: '#',
          external: true,
        },
      ],
    },
    {
      category: 'Guides',
      icon: FileText,
      color: 'green',
      items: [
        {
          title: 'Creating Your First Gig',
          description: 'Step-by-step guide to create a testing gig',
          href: '/gigs/create',
        },
        {
          title: 'Managing Testers',
          description: 'How to view and manage your testers',
          href: '/dashboard/testers',
        },
        {
          title: 'Payment Guide',
          description: 'Understanding payments and refunds',
          href: '/dashboard/payment-history',
        },
      ],
    },
    {
      category: 'Resources',
      icon: Settings,
      color: 'orange',
      items: [
        {
          title: 'Dashboard Overview',
          description: 'Navigate and use the dashboard effectively',
          href: '/dashboard',
        },
        {
          title: 'Gig History',
          description: 'Track all your past and active gigs',
          href: '/dashboard/gig-history',
        },
        {
          title: 'Workspace Settings',
          description: 'Manage your workspace and team',
          href: '#',
        },
      ],
    },
  ];

  const colorClasses = {
    blue: {
      bg: 'bg-blue-100 dark:bg-blue-900/30',
      text: 'text-blue-600 dark:text-blue-400',
      border: 'border-blue-200 dark:border-blue-800',
      gradient: 'from-blue-50 to-blue-100 dark:from-blue-950/30 dark:to-blue-900/30',
    },
    purple: {
      bg: 'bg-purple-100 dark:bg-purple-900/30',
      text: 'text-purple-600 dark:text-purple-400',
      border: 'border-purple-200 dark:border-purple-800',
      gradient: 'from-purple-50 to-purple-100 dark:from-purple-950/30 dark:to-purple-900/30',
    },
    green: {
      bg: 'bg-green-100 dark:bg-green-900/30',
      text: 'text-green-600 dark:text-green-400',
      border: 'border-green-200 dark:border-green-800',
      gradient: 'from-green-50 to-green-100 dark:from-green-950/30 dark:to-green-900/30',
    },
    orange: {
      bg: 'bg-orange-100 dark:bg-orange-900/30',
      text: 'text-orange-600 dark:text-orange-400',
      border: 'border-orange-200 dark:border-orange-800',
      gradient: 'from-orange-50 to-orange-100 dark:from-orange-950/30 dark:to-orange-900/30',
    },
  };

  const quickLinks = [
    { title: 'SDK Integration', href: '/sdk-integration', icon: Code },
    { title: 'Create Gig', href: '/gigs/create', icon: Rocket },
    { title: 'Dashboard', href: '/dashboard', icon: Settings },
    { title: 'Testers', href: '/dashboard/testers', icon: Users },
  ];

  return (
    <ConsoleShell
      title="Documentation"
      subtitle="Complete guides and resources"
      activePath="/documentation"
    >
      <div className="space-y-8">
        {/* Hero Section */}
        <Card className="border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-blue-950/30 dark:via-[#0f172a] dark:to-purple-950/30 shadow-xl">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-lg">
                <BookOpen className="h-7 w-7" />
              </div>
              <div>
                <CardTitle className="text-3xl font-bold text-gray-900 dark:text-[#f1f5f9]">
                  Documentation
                </CardTitle>
                <CardDescription className="text-base mt-1">
                  Complete guides, API references, and resources
                </CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Quick Links */}
        <div className="grid md:grid-cols-4 gap-4">
          {quickLinks.map((link, index) => {
            const Icon = link.icon;
            return (
              <Link key={index} href={link.href}>
                <Card className="shadow-lg hover:shadow-xl transition-all cursor-pointer border-2 border-blue-100 dark:border-blue-800 hover:border-blue-300 dark:hover:border-blue-700">
                  <CardContent className="p-4 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-md mx-auto mb-3">
                      <Icon className="h-6 w-6" />
                    </div>
                    <p className="font-semibold text-gray-900 dark:text-[#f1f5f9]">{link.title}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        {/* Documentation Categories */}
        <div className="space-y-6">
          {docs.map((category, categoryIndex) => {
            const Icon = category.icon;
            const colors = colorClasses[category.color as keyof typeof colorClasses];
            
            return (
              <Card key={categoryIndex} className={`shadow-lg border-2 ${colors.border}`}>
                <CardHeader className={`bg-gradient-to-r ${colors.gradient}`}>
                  <div className="flex items-center gap-3">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${colors.bg} ${colors.text} shadow-md`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <CardTitle className="text-2xl">{category.category}</CardTitle>
                      <CardDescription>{category.items.length} guides available</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid md:grid-cols-2 gap-4">
                    {category.items.map((item, itemIndex) => (
                      <Link
                        key={itemIndex}
                        href={item.href}
                        target={item.external ? '_blank' : undefined}
                        rel={item.external ? 'noopener noreferrer' : undefined}
                      >
                        <Card className="shadow-md hover:shadow-lg transition-all cursor-pointer border border-console-stroke dark:border-slate-700 hover:border-[#1a73e8] dark:hover:border-blue-600">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <h4 className="font-semibold text-gray-900 dark:text-[#f1f5f9] flex-1">
                                {item.title}
                              </h4>
                              {item.badge && (
                                <Badge className={`${colors.bg} ${colors.text} border-0 text-xs`}>
                                  {item.badge}
                                </Badge>
                              )}
                              {item.external && (
                                <ExternalLink className="h-4 w-4 text-console-muted flex-shrink-0" />
                              )}
                            </div>
                            <p className="text-sm text-console-muted dark:text-slate-400">
                              {item.description}
                            </p>
                            <div className="flex items-center gap-1 mt-3 text-sm text-[#1a73e8] dark:text-blue-400">
                              <span className="font-medium">Read more</span>
                              <ArrowRight className="h-4 w-4" />
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Additional Resources */}
        <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border-2 border-green-200 dark:border-green-800 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
              Need Help?
            </CardTitle>
            <CardDescription>
              Can't find what you're looking for? We're here to help!
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" className="border-green-300 dark:border-green-700">
                <FileText className="mr-2 h-4 w-4" />
                Contact Support
              </Button>
              <Button variant="outline" className="border-blue-300 dark:border-blue-700">
                <ExternalLink className="mr-2 h-4 w-4" />
                View GitHub
              </Button>
              <Button variant="outline" className="border-purple-300 dark:border-purple-700">
                <BookOpen className="mr-2 h-4 w-4" />
                Community Forum
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </ConsoleShell>
  );
}

