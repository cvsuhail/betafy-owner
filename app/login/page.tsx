'use client';

import { CSSProperties, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  BellRing,
  CalendarCheck2,
  Github,
  Lock,
  Mail,
  MessageSquare,
  ShieldCheck,
  Smartphone,
  Sparkles,
  MoonStar,
  SunMedium,
} from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import {
  signInWithEmail,
  signInWithGithub,
  signInWithGoogle,
  signUpWithEmail,
} from '@/lib/firebase-auth';

const THEME_STORAGE_KEY = 'betafy-console-theme';

export default function LoginPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    if (!authLoading && user) {
      router.push('/dashboard');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY) as 'light' | 'dark' | null;
    if (storedTheme) {
      setThemeMode(storedTheme);
    } else {
      // Check system preference
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setThemeMode(prefersDark ? 'dark' : 'light');
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
  }, [themeMode]);

  const handleThemeToggle = () => {
    const newMode = themeMode === 'light' ? 'dark' : 'light';
    setThemeMode(newMode);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, newMode);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password);
      }
      router.push('/dashboard');
    } catch (authError) {
      const message =
        authError instanceof Error ? authError.message : 'Unable to complete the request. Try again.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleProviderAuth = async (provider: 'google' | 'github') => {
    setSubmitting(true);
    setError(null);
    try {
      if (provider === 'google') {
        await signInWithGoogle();
      } else {
        await signInWithGithub();
      }
      router.push('/dashboard');
    } catch (authError) {
      const message =
        authError instanceof Error ? authError.message : 'Unable to sign in. Try again.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const formTitle = mode === 'login' ? 'Welcome back' : 'Create your account';
  const formAction = mode === 'login' ? 'Sign In' : 'Create account';
  const secondaryCta =
    mode === 'login' ? "Don't have an account?" : 'Already have an AppReady account?';
  const secondaryActionLabel = mode === 'login' ? 'Create one' : 'Sign in';

  const highlights = [
    {
      icon: ShieldCheck,
      title: 'Vetted Testers',
      description: 'Reliable, verified testers who follow real-device guidelines.',
    },
    {
      icon: CalendarCheck2,
      title: 'Daily Activity Tracking',
      description: 'Automatic tracking of 14-day usage, screenshots, and device authenticity.',
    },
    {
      icon: BellRing,
      title: 'Smart Reminders',
      description: 'Automated alerts ensure testers never miss a day.',
    },
    {
      icon: MessageSquare,
      title: 'Private Feedback',
      description: 'Noise-free, actionable insights delivered straight to you.',
    },
  ];

  const credibilityBadges = [
    'Used by 200+ App Owners',
    'Trusted by Indie Developers',
    'Play Store Compliance Ready',
  ];

  const loginBackgroundPattern: CSSProperties = {
    backgroundImage:
      'radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.35) 1px, transparent 0)',
    backgroundSize: '32px 32px',
  };

  const watermarkRibbons: {
    top: string;
    left: string;
    width: string;
    rotate: string;
    skew: string;
    gradient: string;
    opacity: number;
  }[] = [
    {
      top: '12%',
      left: '-25%',
      width: '180%',
      rotate: '-10deg',
      skew: '-12deg',
      gradient: 'linear-gradient(120deg, rgba(59,130,246,0.25), rgba(14,165,233,0.08))',
      opacity: 0.5,
    },
    {
      top: '48%',
      left: '-35%',
      width: '200%',
      rotate: '6deg',
      skew: '8deg',
      gradient: 'linear-gradient(120deg, rgba(236,72,153,0.18), rgba(139,92,246,0.12))',
      opacity: 0.4,
    },
    {
      top: '78%',
      left: '-20%',
      width: '170%',
      rotate: '-4deg',
      skew: '-10deg',
      gradient: 'linear-gradient(120deg, rgba(14,165,233,0.15), rgba(59,130,246,0.1))',
      opacity: 0.45,
    },
  ];

  return (
    <div className={`relative min-h-screen flex items-center justify-center overflow-hidden p-4 transition-colors duration-500 ${
      themeMode === 'dark' 
        ? 'bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950' 
        : 'bg-gradient-to-br from-blue-50 via-white to-purple-50'
    }`}>
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 opacity-70" style={loginBackgroundPattern} />
        <div className={`absolute -left-10 top-10 h-72 w-72 rounded-full blur-[120px] transition-colors duration-500 ${
          themeMode === 'dark' ? 'bg-sky-900/40' : 'bg-sky-200/60'
        }`} />
        <div className={`absolute bottom-0 right-0 h-72 w-72 rounded-full blur-[140px] transition-colors duration-500 ${
          themeMode === 'dark' ? 'bg-indigo-900/40' : 'bg-indigo-200/60'
        }`} />
        {watermarkRibbons.map((layer, index) => (
          <div
            key={`login-ribbon-${index}`}
            className="absolute flex items-center gap-6 rounded-full border border-white/30 px-10 py-3 text-lg font-black uppercase tracking-[0.7em] text-white/60 shadow-[0_25px_65px_rgba(15,23,42,0.12)] backdrop-blur"
            style={{
              top: layer.top,
              left: layer.left,
              width: layer.width,
              transform: `rotate(${layer.rotate}) skewY(${layer.skew})`,
              backgroundImage: layer.gradient,
              opacity: layer.opacity,
              maskImage: 'radial-gradient(120% 70% at 50% 50%, rgba(0,0,0,0.9), transparent 80%)',
              WebkitMaskImage: 'radial-gradient(120% 70% at 50% 50%, rgba(0,0,0,0.9), transparent 80%)',
            }}
          >
            {Array.from({ length: 5 }).map((_, wordIndex) => (
              <span key={wordIndex}>AppReady</span>
            ))}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={handleThemeToggle}
        className={`fixed top-4 right-4 z-50 inline-flex h-12 w-12 items-center justify-center rounded-full transition-all duration-300 ${
          themeMode === 'dark'
            ? 'bg-slate-800 text-amber-300 border border-slate-700 hover:bg-slate-700'
            : 'bg-white/90 text-slate-700 border border-slate-200 hover:bg-white shadow-lg'
        }`}
        aria-label={themeMode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
      >
        {themeMode === 'light' ? (
          <MoonStar className="h-5 w-5" />
        ) : (
          <SunMedium className="h-5 w-5" />
        )}
      </button>
      <div className={`relative z-10 w-full max-w-6xl overflow-hidden rounded-[40px] px-6 py-10 shadow-2xl transition-all duration-500 lg:px-12 ${
        themeMode === 'dark'
          ? 'bg-slate-900/95 border border-slate-800 backdrop-blur-xl'
          : 'bg-slate-950'
      }`}>
        <div className="pointer-events-none absolute inset-0 opacity-60">
          <div className={`absolute -left-12 top-10 h-64 w-64 rounded-full blur-[120px] transition-colors duration-500 ${
            themeMode === 'dark' ? 'bg-purple-900/30' : 'bg-purple-500/40'
          }`} />
          <div className={`absolute bottom-0 right-0 h-80 w-80 rounded-full blur-[140px] transition-colors duration-500 ${
            themeMode === 'dark' ? 'bg-sky-900/20' : 'bg-sky-500/30'
          }`} />
        </div>

        <div className="relative grid gap-12 text-white lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white/80 backdrop-blur">
              <Sparkles className="h-4 w-4 text-amber-300" />
              Release with confidence
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
                Ship reliable releases with AppReady Owner
              </h1>
            </div>

            <p className="text-base text-white/80">
              No more finding testers, reminding them daily, or worrying about Play Store rejection.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              {highlights.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="group rounded-2xl border border-white/10 bg-white/5 p-4 transition hover:border-white/40 hover:bg-white/10"
                >
                  <div className="mb-3 inline-flex rounded-full bg-white/10 p-2">
                    <Icon className="h-5 w-5 text-emerald-300" />
                  </div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="text-sm text-white/70">{description}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              {credibilityBadges.map((badge) => (
                <div
                  key={badge}
                  className="rounded-full border border-white/10 bg-white/5 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-white/70"
                >
                  {badge}
                </div>
              ))}
            </div>

          </div>

          <Card className={`border-white/10 shadow-2xl backdrop-blur transition-all duration-500 ${
            themeMode === 'dark'
              ? 'bg-slate-800/95 border-slate-700 text-slate-100'
              : 'bg-white/95 text-slate-900'
          }`}>
            <CardHeader className="space-y-1">
              <div className="flex items-center gap-3">
                <div className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl transition-colors duration-300 ${
                  themeMode === 'dark'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-900 text-white'
                }`}>
                  <Smartphone className="h-6 w-6" />
                </div>
                <div>
                  <p className={`text-sm font-medium transition-colors duration-300 ${
                    themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    AppReady Owner
                  </p>
                  <CardTitle className={`text-2xl font-bold transition-colors duration-300 ${
                    themeMode === 'dark' ? 'text-slate-100' : 'text-slate-900'
                  }`}>
                    {formTitle}
                  </CardTitle>
                </div>
              </div>
              <CardDescription className={themeMode === 'dark' ? 'text-slate-400' : ''}>
                {mode === 'login'
                  ? 'Sign in to manage your app testing program.'
                  : 'Create an account to manage testing programs.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className={`text-sm font-semibold transition-colors duration-300 ${
                    themeMode === 'dark' ? 'text-slate-300' : 'text-slate-700'
                  }`}>
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="owner@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className={`h-12 rounded-xl transition-all duration-300 ${
                      themeMode === 'dark'
                        ? 'border-slate-700 bg-slate-700/50 text-slate-100 placeholder:text-slate-500 focus:border-blue-500'
                        : 'border-slate-200 bg-white/70 text-slate-900'
                    }`}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className={`text-sm font-semibold transition-colors duration-300 ${
                    themeMode === 'dark' ? 'text-slate-300' : 'text-slate-700'
                  }`}>
                    Password
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className={`h-12 rounded-xl transition-all duration-300 ${
                      themeMode === 'dark'
                        ? 'border-slate-700 bg-slate-700/50 text-slate-100 placeholder:text-slate-500 focus:border-blue-500'
                        : 'border-slate-200 bg-white/70 text-slate-900'
                    }`}
                  />
                </div>
                <div className="flex items-center justify-between text-sm">
                  <div className={`flex items-center gap-2 transition-colors duration-300 ${
                    themeMode === 'dark' ? 'text-slate-400' : 'text-slate-600'
                  }`}>
                    <Checkbox id="remember" />
                    <Label htmlFor="remember" className={`text-sm font-medium transition-colors duration-300 ${
                      themeMode === 'dark' ? 'text-slate-400' : 'text-slate-600'
                    }`}>
                      Remember me
                    </Label>
                  </div>
                  <button type="button" className="font-medium text-primary hover:underline transition-colors duration-300">
                    Forgot password?
                  </button>
                </div>
                {error && (
                  <p className={`rounded-xl px-4 py-2 text-sm transition-colors duration-300 ${
                    themeMode === 'dark'
                      ? 'bg-red-900/30 text-red-300 border border-red-800'
                      : 'bg-red-50 text-red-600'
                  }`}>
                    {error}
                  </p>
                )}
                <Button
                  type="submit"
                  className="w-full rounded-2xl py-3 text-base transition-all duration-300 hover:scale-[1.02]"
                  size="lg"
                  disabled={submitting}
                >
                  {submitting ? 'Please wait…' : formAction}
                </Button>
              </form>

              <div className={`flex items-center gap-3 text-xs uppercase tracking-widest transition-colors duration-300 ${
                themeMode === 'dark' ? 'text-slate-500' : 'text-slate-400'
              }`}>
                <div className={`h-px flex-1 transition-colors duration-300 ${
                  themeMode === 'dark' ? 'bg-slate-700' : 'bg-slate-200'
                }`} />
                Or continue with
                <div className={`h-px flex-1 transition-colors duration-300 ${
                  themeMode === 'dark' ? 'bg-slate-700' : 'bg-slate-200'
                }`} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  className={`h-12 rounded-2xl transition-all duration-300 hover:scale-[1.02] ${
                    themeMode === 'dark'
                      ? 'border-slate-700 bg-slate-800/50 text-slate-200 hover:bg-slate-700 hover:border-slate-600'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                  onClick={() => handleProviderAuth('google')}
                  disabled={submitting}
                >
                  <Mail className="mr-2 h-4 w-4" />
                  Continue with Google
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className={`h-12 rounded-2xl transition-all duration-300 hover:scale-[1.02] ${
                    themeMode === 'dark'
                      ? 'border-slate-700 bg-slate-800/50 text-slate-200 hover:bg-slate-700 hover:border-slate-600'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                  onClick={() => handleProviderAuth('github')}
                  disabled={submitting}
                >
                  <Github className="mr-2 h-4 w-4" />
                  Continue with GitHub
                </Button>
              </div>

              <div className={`text-center text-sm transition-colors duration-300 ${
                themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
              }`}>
                <p>{secondaryCta}</p>
                <button
                  type="button"
                  className="font-semibold text-primary hover:underline transition-colors duration-300"
                  onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                  disabled={submitting}
                >
                  {secondaryActionLabel}
                </button>
              </div>

              <div className={`flex flex-col gap-3 text-center text-sm transition-colors duration-300 ${
                themeMode === 'dark' ? 'text-slate-400' : 'text-slate-500'
              }`}>
                <div className={`mx-auto inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-all duration-300 ${
                  themeMode === 'dark'
                    ? 'border-slate-700 bg-slate-800/50 text-slate-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}>
                  <Lock className={`h-4 w-4 transition-colors duration-300 ${
                    themeMode === 'dark' ? 'text-emerald-400' : 'text-emerald-500'
                  }`} />
                  Secure authentication with encryption & device binding.
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

