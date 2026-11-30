'use client';

import React, { useEffect, useRef, useState } from 'react';

interface CodeSnippet {
  raw: string;
  tokens: Array<{ text: string; tone: 'keyword' | 'accent' | 'ink' | 'muted' }>;
}

const CODE_SNIPPETS: CodeSnippet[] = [
  {
    raw: 'const arjay = developer;',
    tokens: [
      { text: 'const ', tone: 'keyword' },
      { text: 'arjay', tone: 'accent' },
      { text: ' = ', tone: 'muted' },
      { text: 'developer', tone: 'ink' },
      { text: ';', tone: 'keyword' },
    ],
  },
  {
    raw: 'function build() => ui;',
    tokens: [
      { text: 'function ', tone: 'keyword' },
      { text: 'build', tone: 'accent' },
      { text: '() ', tone: 'muted' },
      { text: '=> ', tone: 'keyword' },
      { text: 'ui', tone: 'ink' },
      { text: ';', tone: 'keyword' },
    ],
  },
  {
    raw: '<ArJay stack="full" />',
    tokens: [
      { text: '<', tone: 'keyword' },
      { text: 'ArJay', tone: 'accent' },
      { text: ' stack=', tone: 'muted' },
      { text: '"full"', tone: 'ink' },
      { text: ' />', tone: 'keyword' },
    ],
  },
  {
    raw: 'export default creator;',
    tokens: [
      { text: 'export default ', tone: 'keyword' },
      { text: 'creator', tone: 'accent' },
      { text: ';', tone: 'keyword' },
    ],
  },
];

const TARGET_NAME = 'Ar-jay';
const GLYPHS = '01<>/{}[]$#=;:*_+-~%&';

type Phase = 'idle' | 'glitch-out' | 'scramble-in' | 'code' | 'reconstruct';

function randomGlyph(): string {
  return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
}

export default function HeroGlitchName() {
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  // Keep serif text (max 6 chars) strictly separate from inline code text so serif never overflows!
  const [serifText, setSerifText] = useState<string>(TARGET_NAME);
  const [codeText, setCodeText] = useState<string>(CODE_SNIPPETS[0].raw);
  const [snippetIdx, setSnippetIdx] = useState<number>(0);
  const isVisibleRef = useRef<boolean>(true);
  const triggerCycleRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const observer = new IntersectionObserver(
      (entries) => {
        isVisibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.1 }
    );
    observer.observe(el);

    let cancelled = false;
    let activeTimers: number[] = [];
    let currentIndex = 0;
    let cycleRunning = false;

    const clearAllTimers = () => {
      activeTimers.forEach((id) => window.clearTimeout(id));
      activeTimers = [];
    };

    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      activeTimers.push(id);
      return id;
    };

    const scheduleNextCycle = (delayMs: number) => {
      if (cancelled) return;
      schedule(() => {
        if (cancelled) return;
        if (!isVisibleRef.current || document.hidden) {
          scheduleNextCycle(1800);
          return;
        }
        runCycle();
      }, delayMs);
    };

    const runCycle = () => {
      if (cancelled || cycleRunning) return;
      cycleRunning = true;

      const snippet = CODE_SNIPPETS[currentIndex];
      setSnippetIdx(currentIndex);
      currentIndex = (currentIndex + 1) % CODE_SNIPPETS.length;

      // Phase 1: Brief RGB chromatic glitch on "Ar-jay" (240ms)
      setSerifText(TARGET_NAME);
      setPhase('glitch-out');

      schedule(() => {
        if (cancelled) return;
        // Phase 2: Rapid scramble decode into code snippet inside the compact monospace pill (400ms)
        const target = snippet.raw;
        const steps = 10;
        let step = 0;

        const tickScrambleIn = () => {
          if (cancelled) return;
          step += 1;
          const progress = step / steps;
          const lockedCount = Math.floor(progress * target.length);
          let nextStr = '';
          for (let i = 0; i < target.length; i++) {
            if (target[i] === ' ') {
              nextStr += ' ';
            } else if (i < lockedCount) {
              nextStr += target[i];
            } else {
              nextStr += randomGlyph();
            }
          }
          setCodeText(nextStr);
          if (step === 1) {
            setPhase('scramble-in');
          }

          if (step < steps) {
            schedule(tickScrambleIn, 38);
          } else {
            // Phase 3: Crisp syntax-highlighted code hold (1650ms)
            setCodeText(target);
            setPhase('code');

            schedule(() => {
              if (cancelled) return;
              // Phase 4: Reconstruct smoothly back into "Ar-jay" (400ms)
              const reconSteps = 10;
              let rStep = 0;

              const tickReconstruct = () => {
                if (cancelled) return;
                rStep += 1;
                const rProgress = rStep / reconSteps;
                const locked = Math.floor(rProgress * TARGET_NAME.length);
                let out = '';
                for (let i = 0; i < TARGET_NAME.length; i++) {
                  if (i < locked) {
                    out += TARGET_NAME[i];
                  } else {
                    out += randomGlyph();
                  }
                }
                setSerifText(out);
                if (rStep === 1) {
                  setPhase('reconstruct');
                }

                if (rStep < reconSteps) {
                  schedule(tickReconstruct, 38);
                } else {
                  setSerifText(TARGET_NAME);
                  setPhase('idle');
                  cycleRunning = false;
                  // Repeat every 5.6 - 6.4 seconds
                  const nextDelay = 5600 + Math.floor(Math.random() * 800);
                  scheduleNextCycle(nextDelay);
                }
              };

              tickReconstruct();
            }, 1650);
          }
        };

        tickScrambleIn();
      }, 240);
    };

    triggerCycleRef.current = () => {
      if (!cycleRunning && !cancelled) {
        clearAllTimers();
        runCycle();
      }
    };

    // Initial cycle fires gently 3.2s after load so visitors clearly see "Ar-jay" first
    scheduleNextCycle(3200);

    return () => {
      cancelled = true;
      triggerCycleRef.current = null;
      clearAllTimers();
      observer.disconnect();
    };
  }, []);

  const currentSnippet = CODE_SNIPPETS[snippetIdx];
  const isCodePhase = phase === 'scramble-in' || phase === 'code';
  const isGlitching = phase === 'glitch-out' || phase === 'reconstruct';

  return (
    <span
      ref={wrapperRef}
      onMouseEnter={() => {
        if (phase === 'idle' && triggerCycleRef.current) {
          triggerCycleRef.current();
        }
      }}
      data-hero-glitch-phase={phase}
      className="hero-glitch-root relative inline-block align-baseline text-[#FF5A5F]"
    >
      {/* Screen-reader accessible canonical name */}
      <span className="sr-only">{TARGET_NAME}</span>

      {/* Invisible layout anchor — strictly preserves exact line-height & width (0 CLS) */}
      <span aria-hidden="true" className="invisible select-none">
        {TARGET_NAME}
      </span>

      {/* Serif "Ar-jay" layer + Cyan/Red Chromatic Split echoes (NEVER receives 24-char code text) */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 inline-flex items-baseline whitespace-nowrap transition-opacity duration-75 ${
          isCodePhase ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <span className={`relative inline-block ${isGlitching ? 'hero-glitch-core' : ''}`}>
          {serifText}
        </span>

        {isGlitching && (
          <>
            <span
              className="hero-glitch-cyan pointer-events-none absolute inset-0 text-[#22D3EE] select-none"
              aria-hidden="true"
            >
              {serifText}
            </span>
            <span
              className="hero-glitch-red pointer-events-none absolute inset-0 text-[#FF5A5F] select-none"
              aria-hidden="true"
            >
              {serifText}
            </span>
          </>
        )}
      </span>

      {/* Inline Futuristic Hacker Code Layer (zero layout shift, exact monospace spacing via whitespace-pre) */}
      <span
        aria-hidden="true"
        className={`hero-code-pill pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 z-40 inline-flex items-center whitespace-pre rounded-lg border px-2 py-1 sm:px-2.5 sm:py-1.5 font-mono font-semibold tracking-[-0.02em] text-[9.5px] min-[390px]:text-[10.5px] sm:text-[14.5px] md:text-[12px] lg:text-[15.5px] xl:text-[20px] leading-none transition-[opacity,transform] duration-150 ${
          isCodePhase ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
      >
        {phase === 'code' ? (
          <span className="inline-flex items-center whitespace-pre">
            {currentSnippet.tokens.map((tok, i) => (
              <span
                key={i}
                className={`whitespace-pre ${
                  tok.tone === 'keyword'
                    ? 'hero-code-keyword text-[#22D3EE] drop-shadow-[0_0_8px_rgba(34,211,238,0.45)]'
                    : tok.tone === 'accent'
                      ? 'text-[#FF5A5F] drop-shadow-[0_0_8px_rgba(255,90,95,0.45)]'
                      : tok.tone === 'muted'
                        ? 'hero-code-muted text-zinc-400'
                        : 'hero-code-ink text-white'
                }`}
              >
                {tok.text}
              </span>
            ))}
            <span className="hero-code-caret ml-1 inline-block h-[1em] w-[0.45em] bg-[#22D3EE] align-middle" />
          </span>
        ) : (
          <span className="hero-code-scramble whitespace-pre text-[#22D3EE]/90">{codeText}</span>
        )}
      </span>
    </span>
  );
}
