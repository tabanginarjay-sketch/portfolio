'use client';

import React, { useEffect, useState } from 'react';

const STORAGE_KEY = 'arjay_portfolio_boot_seen_v1';

const BOOT_LINES = [
  { cmd: 'sys.init("arjay.dev")', status: 'OK' },
  { cmd: 'mount interactive_portrait & motion_rig', status: 'OK' },
  { cmd: 'portfolio.render({ theme: "interactive" })', status: 'READY' },
];

export default function SystemBootIntro() {
  const [stage, setStage] = useState<'hidden' | 'active' | 'exiting'>('hidden');
  const [visibleLines, setVisibleLines] = useState<number>(1);
  const [progress, setProgress] = useState<number>(18);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === '1') {
        return;
      }
      window.sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // Proceed gracefully if sessionStorage is restricted
    }

    setStage('active');

    const t1 = window.setTimeout(() => {
      setVisibleLines(2);
      setProgress(58);
    }, 240);

    const t2 = window.setTimeout(() => {
      setVisibleLines(3);
      setProgress(100);
    }, 520);

    const t3 = window.setTimeout(() => {
      setStage('exiting');
    }, 920);

    const t4 = window.setTimeout(() => {
      setStage('hidden');
    }, 1280);

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStage('exiting');
        window.setTimeout(() => setStage('hidden'), 240);
      }
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  if (stage === 'hidden') return null;

  const dismiss = () => {
    setStage('exiting');
    window.setTimeout(() => setStage('hidden'), 240);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Initializing portfolio interface"
      onClick={dismiss}
      className={`boot-overlay fixed inset-0 z-[80] flex items-center justify-center bg-[#030304]/96 backdrop-blur-md px-6 transition-[opacity,transform] duration-350 ease-out select-none ${
        stage === 'exiting' ? 'opacity-0 -translate-y-2 pointer-events-none' : 'opacity-100 translate-y-0'
      }`}
    >
      <div
        className="boot-panel relative w-full max-w-md rounded-2xl border p-5 sm:p-6 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.9),0_0_40px_-12px_rgba(34,211,238,0.18)] space-y-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top electric blue-to-violet hairline accent */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#38BDF8] via-[#6366F1] to-[#D946EF]"
        />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#8B5CF6] shadow-[0_0_8px_rgba(139,92,246,0.9)]" />
            <span className="h-2 w-2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_rgba(56,189,248,0.85)]" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-300">
              ARJAY.DEV // BOOT
            </span>
          </div>

          <button
            type="button"
            onClick={dismiss}
            className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
          >
            Skip [ESC]
          </button>
        </div>

        <div className="space-y-1.5 font-mono text-[11px] sm:text-xs">
          {BOOT_LINES.slice(0, visibleLines).map((line, i) => (
            <div
              key={line.cmd}
              className="flex items-center justify-between gap-3 text-zinc-300 animate-fade-in"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <span className="truncate">
                <span className="text-[#22D3EE] mr-1.5">&gt;</span>
                {line.cmd}
              </span>
              <span
                className={`shrink-0 text-[10px] font-bold ${
                  line.status === 'READY' ? 'text-violet-400' : 'text-emerald-400'
                }`}
              >
                [{line.status}]
              </span>
            </div>
          ))}
        </div>

        {/* GPU ScaleX Progress Indicator */}
        <div className="space-y-1.5 pt-1">
          <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-900">
            <div
              className="h-full w-full origin-left bg-gradient-to-r from-[#38BDF8] via-[#6366F1] to-[#D946EF] transition-transform duration-300 ease-out"
              style={{ transform: `scaleX(${progress / 100})` }}
            />
          </div>
          <div className="flex items-center justify-between font-mono text-[10px] text-zinc-500">
            <span>INITIALIZING INTERFACE</span>
            <span className="tabular-nums text-zinc-300">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
