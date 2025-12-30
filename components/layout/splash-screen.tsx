'use client';

import { useEffect, useState } from 'react';
import { Rocket, ShieldCheck, Sparkles } from 'lucide-react';

import { cn } from '@/lib/utils';

const DISMISS_KEY = 'appready-owner-splash-dismissed';

const statusPhrases = [
  'Assembling your testing console',
  'Checking secure authentication',
  'Syncing vetted tester roster',
  'Polishing launch controls',
];

export function SplashScreen() {
  const [shouldRender, setShouldRender] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [phraseIndex, setPhraseIndex] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    if (sessionStorage.getItem(DISMISS_KEY)) {
      return;
    }

    setShouldRender(true);

    const showTimer = window.setTimeout(() => setIsVisible(true), 30);
    const phraseTimer = window.setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % statusPhrases.length);
    }, 1300);

    let teardownTimer: number | null = null;

    const hideTimer = window.setTimeout(() => {
      setIsVisible(false);
      sessionStorage.setItem(DISMISS_KEY, '1');
      teardownTimer = window.setTimeout(() => setShouldRender(false), 600);
    }, 3200);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
      window.clearInterval(phraseTimer);
      if (teardownTimer) {
        window.clearTimeout(teardownTimer);
      }
    };
  }, []);

  if (!shouldRender) {
    return null;
  }

  return (
    <div
      className={cn(
        'fixed inset-0 z-[999] flex items-center justify-center overflow-hidden bg-slate-950/95 text-white transition-opacity duration-500 ease-out',
        isVisible ? 'opacity-100 pointer-events-auto' : 'pointer-events-none opacity-0'
      )}
      aria-hidden="true"
    >
      <div className="absolute inset-0">
        <div className="animate-splash-blob absolute -left-32 top-0 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-sky-400/60 via-blue-500/40 to-purple-500/60 blur-[110px]" />
        <div className="animate-splash-blob absolute bottom-0 right-[-120px] h-[360px] w-[360px] rounded-full bg-gradient-to-br from-indigo-500/40 via-purple-500/30 to-pink-500/30 blur-[120px]" />
        <div className="animate-splash-glow absolute inset-x-10 top-24 h-12 rounded-full bg-gradient-to-r from-white/10 via-white/40 to-white/10 blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-6 px-8 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[0.65rem] font-medium uppercase tracking-[0.4em] text-white/70">
          <Sparkles className="h-4 w-4 text-amber-300" />
          AppReady Owner
        </div>

        <div className="flex flex-col items-center gap-3">
          <div className="flex items-center justify-center">
            <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl border border-white/15 bg-white/5 shadow-[0_25px_65px_rgba(15,23,42,0.55)] backdrop-blur">
              <Rocket className="h-9 w-9 text-sky-300" />
              <div className="absolute inset-1 rounded-2xl border border-white/10" />
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Preparing your console</h2>
            <p className="text-sm text-white/70 md:text-base">{statusPhrases[phraseIndex]}</p>
          </div>
        </div>

        <div className="relative mt-4 h-1.5 w-56 overflow-hidden rounded-full bg-white/10">
          <div className="animate-splash-progress absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r from-sky-400 via-blue-500 to-purple-500" />
        </div>

        <div className="flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.3em] text-white/50">
          <ShieldCheck className="h-4 w-4 text-emerald-300" />
          Secure launch mode
        </div>
      </div>
    </div>
  );
}

