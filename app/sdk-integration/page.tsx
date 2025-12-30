'use client';

import { useState } from 'react';
import { ConsoleShell } from '@/components/layout/console-shell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Copy, 
  CheckCircle2, 
  Code, 
  Rocket, 
  Database, 
  Check,
  ArrowRight,
  Sparkles,
  Zap
} from 'lucide-react';

export default function SDKIntegrationPage() {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = async (code: string, id: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const CodeBlock = ({ code, language = 'dart', id }: { code: string; language?: string; id: string }) => (
    <div className="relative group">
      <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-sm text-slate-100 font-mono">
        <code>{code}</code>
      </pre>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => handleCopy(code, id)}
        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 hover:bg-slate-700 text-white"
      >
        {copiedCode === id ? (
          <>
            <Check className="mr-2 h-4 w-4" />
            Copied!
          </>
        ) : (
          <>
            <Copy className="mr-2 h-4 w-4" />
            Copy
          </>
        )}
      </Button>
    </div>
  );

  return (
    <ConsoleShell
      title="SDK Integration Guide"
      subtitle="Simple guide to integrate AppReady SDK in your Flutter app"
      activePath="/sdk-integration"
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
                  AppReady SDK Integration
                </CardTitle>
                <CardDescription className="text-base mt-1">
                  Simple guide to integrate AppReady SDK in your Flutter app
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-[#94a3b8]">
              <Zap className="h-4 w-4 text-yellow-500" />
              <span className="font-semibold">Quick Integration:</span>
              <span>Just 3 simple steps to get started</span>
            </div>
          </CardContent>
        </Card>

        {/* Quick Integration Steps */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Sparkles className="h-6 w-6 text-blue-600" />
              Quick Integration (3 Steps)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-8">
            {/* Step 1 */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white font-bold text-lg shadow-md">
                  1
                </div>
                <h3 className="text-xl font-bold text-gray-900">Add Dependency</h3>
              </div>
              <CodeBlock
                id="step1"
                code={`# pubspec.yaml
dependencies:
  tester_heartbeat_sdk:
    git:
      url: https://github.com/cvsuhail/betafy-sdk.git
      path: betafy-sdk
      ref: main`}
                language="yaml"
              />
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-[#94a3b8] bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 border border-blue-100 dark:border-blue-800">
                <Code className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span>Run: <code className="bg-white dark:bg-[#0f172a] px-2 py-1 rounded font-mono text-blue-700 dark:text-blue-300">flutter pub get</code></span>
              </div>
            </div>

            {/* Step 2 */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-600 text-white font-bold text-lg shadow-md">
                  2
                </div>
                <h3 className="text-xl font-bold text-gray-900">Initialize Your Firebase</h3>
              </div>
              <CodeBlock
                id="step2"
                code={`// main.dart
import 'package:firebase_core/firebase_core.dart';
import 'firebase_options.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(
    options: DefaultFirebaseOptions.currentPlatform,
  );
  runApp(MyApp());
}`}
              />
              <div className="flex items-start gap-2 text-sm text-gray-700 dark:text-[#94a3b8] bg-purple-50 dark:bg-purple-950/30 rounded-lg p-3 border border-purple-100 dark:border-purple-800">
                <CheckCircle2 className="h-5 w-5 text-purple-600 dark:text-purple-400 mt-0.5 flex-shrink-0" />
                <span className="font-semibold">Keep your existing Firebase initialization - no changes needed!</span>
              </div>
            </div>

            {/* Step 3 */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-600 text-white font-bold text-lg shadow-md">
                  3
                </div>
                <h3 className="text-xl font-bold text-gray-900">Wrap Your App</h3>
              </div>
              <CodeBlock
                id="step3"
                code={`// main.dart
import 'package:tester_heartbeat_sdk/tester_heartbeat_sdk.dart';

class MyApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return AppReadyWrapperSimple(
      sdkFirebaseOptions: AppReadyFirebaseOptions.currentPlatform,
      child: MaterialApp(
        home: HomeScreen(),
      ),
    );
  }
}`}
              />
              <div className="flex items-start gap-2 text-sm text-gray-700 dark:text-[#94a3b8] bg-green-50 dark:bg-green-950/30 rounded-lg p-3 border border-green-100 dark:border-green-800">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                <span className="font-semibold">That's it! SDK is now tracking tester activity.</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Complete Example */}
        <Card className="shadow-lg border-2 border-blue-100 dark:border-blue-800">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-white dark:from-blue-950/30 dark:to-[#0f172a]">
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Code className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              Complete Example
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CodeBlock
              id="complete-example"
              code={`import 'package:flutter/material.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:tester_heartbeat_sdk/tester_heartbeat_sdk.dart';
import 'firebase_options.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(
    options: DefaultFirebaseOptions.currentPlatform,
  );
  runApp(MyApp());
}

class MyApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return AppReadyWrapperSimple(
      sdkFirebaseOptions: AppReadyFirebaseOptions.currentPlatform,
      child: MaterialApp(
        title: 'My App',
        home: HomeScreen(),
      ),
    );
  }
}

class HomeScreen extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('My App')),
      body: Center(child: Text('SDK is tracking!')),
    );
  }
}`}
            />
          </CardContent>
        </Card>

        {/* How Firebase Works */}
        <Card className="shadow-lg border-2 border-purple-100 dark:border-purple-800">
          <CardHeader className="bg-gradient-to-r from-purple-50 to-white dark:from-purple-950/30 dark:to-[#0f172a]">
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Database className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              How Firebase Works
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Your App */}
              <div className="rounded-xl border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50 to-white dark:from-blue-950/30 dark:to-[#0f172a] p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md">
                    <Code className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-[#f1f5f9]">Your App</h3>
                </div>
                <ul className="space-y-2 text-gray-700 dark:text-[#94a3b8]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                    <span>Uses <strong>your Firebase project</strong> for app features</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                    <span>No changes needed</span>
                  </li>
                </ul>
              </div>

              {/* SDK */}
              <div className="rounded-xl border-2 border-purple-200 dark:border-purple-800 bg-gradient-to-br from-purple-50 to-white dark:from-purple-950/30 dark:to-[#0f172a] p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-600 text-white shadow-md">
                    <Rocket className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-[#f1f5f9]">SDK</h3>
                </div>
                <ul className="space-y-2 text-gray-700 dark:text-[#94a3b8]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-purple-600 dark:text-purple-400 mt-0.5 flex-shrink-0" />
                    <span>Uses <strong>betafy-2e207</strong> for tracking</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-purple-600 dark:text-purple-400 mt-0.5 flex-shrink-0" />
                    <span>Automatically handled by SDK</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-purple-600 dark:text-purple-400 mt-0.5 flex-shrink-0" />
                    <span>All tester data goes to betafy-2e207</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="rounded-xl border-2 border-green-200 dark:border-green-800 bg-gradient-to-br from-green-50 to-white dark:from-green-950/30 dark:to-[#0f172a] p-6">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
                <p className="text-lg font-bold text-gray-900 dark:text-[#f1f5f9]">
                  Result: Your app and SDK use different Firebase projects - no conflicts!
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* What Happens */}
        <Card className="shadow-lg border-2 border-green-100 dark:border-green-800">
          <CardHeader className="bg-gradient-to-r from-green-50 to-white dark:from-green-950/30 dark:to-[#0f172a]">
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Zap className="h-6 w-6 text-green-600 dark:text-green-400" />
              What Happens
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { step: 'App starts', action: 'SDK checks if claimed' },
                { step: 'If not claimed', action: 'Shows claim code screen' },
                { step: 'User enters code', action: 'SDK verifies with betafy-2e207' },
                { step: 'After claim', action: 'App works normally' },
                { step: 'On app open', action: 'SDK sends heartbeat to betafy-2e207' },
              ].map((item, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 rounded-xl border-2 border-gray-200 dark:border-[#1e293b] bg-white dark:bg-[#0f172a] p-4 hover:border-green-300 dark:hover:border-green-700 hover:shadow-md transition-all"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 font-bold text-lg flex-shrink-0">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-gray-900 dark:text-[#f1f5f9]">{item.step}</p>
                  </div>
                  <ArrowRight className="h-5 w-5 text-gray-400 dark:text-[#94a3b8] flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-gray-700 dark:text-[#94a3b8]">{item.action}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Success Banner */}
        <Card className="border-2 border-green-200 dark:border-green-800 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 shadow-lg">
          <CardContent className="p-6 text-center">
            <div className="flex items-center justify-center gap-3 mb-3">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
              <h3 className="text-2xl font-bold text-gray-900 dark:text-[#f1f5f9]">Ready to Integrate?</h3>
            </div>
            <p className="text-gray-700 dark:text-[#94a3b8] mb-4">
              Follow the 3 simple steps above and you're all set! The SDK will automatically handle tester tracking.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Badge className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-300 dark:border-green-700 px-4 py-2">
                <CheckCircle2 className="mr-2 h-4 w-4" />
                3 Simple Steps
              </Badge>
              <Badge className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700 px-4 py-2">
                <Code className="mr-2 h-4 w-4" />
                Copy-Paste Ready
              </Badge>
              <Badge className="bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700 px-4 py-2">
                <Rocket className="mr-2 h-4 w-4" />
                Auto Tracking
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </ConsoleShell>
  );
}
