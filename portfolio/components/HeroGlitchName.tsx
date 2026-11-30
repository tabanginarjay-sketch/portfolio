'use client';

import React, { useEffect, useRef, useState } from 'react';

interface CodeSnippet {
  raw: string;
  tokens: Array<{ text: string; tone: 'keyword' | 'accent' | 'ink' | 'muted' }>;
}

// Curated, compact developer expressions that fit cleanly inside the exact inline "Ar-jay" space
const CODE_SNIPPETS: CodeSnippet[] = [
  {
    raw: 'const arjay = dev;',
    tokens: [
      { text: 'const ', tone: 'keyword' },
      { text: 'arjay', tone: 'accent' },
      { text: ' = ', tone: 'muted' },
      { text: 'dev', tone: 'ink' },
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
    raw: 'build(web, mobile);',
    tokens: [
      { text: 'build', tone: 'accent' },
      { text: '(', tone: 'keyword' },
      { text: 'web', tone: 'ink' },
      { text: ', ', tone: 'muted' },
      { text: 'mobile', tone: 'ink' },
      { text: ');', tone: 'keyword' },
    ],
  },
  {
    raw: 'export default dev;',
    tokens: [
      { text: 'export default ', tone: 'keyword' },
      { text: 'dev', tone: 'accent' },
      { text: ';', tone: 'keyword' },
    ],
  },
];

const TARGET_NAME = 'Ar-jay';
const DECODE_CHARS = 'abcdefghijklmnopqrstuvwxyz<>/=();';

type Phase = 'name' | 'morph-to-code' | 'code' | 'morph-to-name';

function deterministicGlyph(seed: number): string {
  return DECODE_CHARS[Math.abs(seed) % DECODE_CHARS.length];
}

export default function HeroGlitchName() {
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const [phase, setPhase] = useState<Phase>('name');
  const [displayText, setDisplayText] = useState<string>(TARGET_NAME);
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
          scheduleNextCycle(2000);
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

      // Phase 1: Calm, single-layer progressive decode from "Ar-jay" -> code snippet (~360ms)
      const target = snippet.raw;
      const steps = 8;
      let step = 0;
      setPhase('morph-to-code');

      const tickToCode = () => {
        if (cancelled) return;
        step += 1;
        const locked = Math.floor((step / steps) * target.length);
        let out = '';
        for (let i = 0; i < target.length; i++) {
          if (target[i] === ' ') {
            out += ' ';
          } else if (i < locked) {
            out += target[i];
          } else if (i < locked + 2) {
            out += deterministicGlyph(i * 7 + step * 13);
          } else {
            out += ' ';
          }
        }
        setDisplayText(out.trimEnd());

        if (step < steps) {
          schedule(tickToCode, 42);
        } else {
          // Phase 2: Clean syntax-highlighted inline code hold (2200ms)
          setDisplayText(target);
          setPhase('code');

          schedule(() => {
            if (cancelled) return;
            // Phase 3: Smooth single-layer resolve back into serif "Ar-jay" (~320ms)
            const backSteps = 7;
            let bStep = 0;
            setPhase('morph-to-name');

            const tickToName = () => {
              if (cancelled) return;
              bStep += 1;
              const lockedName = Math.floor((bStep / backSteps) * TARGET_NAME.length);
              let outName = '';
              for (let i = 0; i < TARGET_NAME.length; i++) {
                if (i < lockedName) {
                  outName += TARGET_NAME[i];
                } else {
                  outName += deterministicGlyph(i * 11 + bStep * 5);
                }
              }
              setDisplayText(outName);

              if (bStep < backSteps) {
                schedule(tickToName, 42);
              } else {
                setDisplayText(TARGET_NAME);
                setPhase('name');
                cycleRunning = false;
                // Calm 6.0 - 6.8s breathing interval between cycles
                const nextDelay = 6000 + Math.floor(Math.random() * 800);
                scheduleNextCycle(nextDelay);
              }
            };

            tickToName();
          }, 2200);
        }
      };

      tickToCode();
    };

    triggerCycleRef.current = () => {
      if (!cycleRunning && !cancelled) {
        clearAllTimers();
        runCycle();
      }
    };

    // Hold pure "Ar-jay" for 4.2s on initial visit so the user always sees the clean name first
    scheduleNextCycle(4200);

    return () => {
      cancelled = true;
      triggerCycleRef.current = null;
      clearAllTimers();
      observer.disconnect();
    };
  }, []);

  const currentSnippet = CODE_SNIPPETS[snippetIdx];
  const isCodeVisual = phase === 'morph-to-code' || phase === 'code';

  return (
    <span
      ref={wrapperRef}
      onMouseEnter={() => {
        if (phase === 'name' && triggerCycleRef.current) {
          triggerCycleRef.current();
        }
      }}
      data-hero-glitch-phase={phase}
      className="hero-glitch-root relative inline-block align-baseline text-[#FF5A5F]"
    >
      {/* Screen-reader canonical text (visually hidden) */}
      <span className="sr-only">{TARGET_NAME}</span>

      {/* Invisible layout anchor strictly reserves exact serif width & baseline (0 CLS) */}
      <span aria-hidden="true" className="invisible select-none">
        {TARGET_NAME}
      </span>

      {/* SINGLE visually readable active text layer — ZERO duplicate ghost copies, ZERO floating box clutter */}
      <span
        aria-hidden="true"
        className="absolute inset-0 inline-flex items-baseline whitespace-nowrap"
      >
        {isCodeVisual ? (
          <span className="hero-inline-code inline-flex items-baseline self-center whitespace-pre border-b border-[#22D3EE]/35 pb-0.5 font-mono font-medium tracking-[-0.02em] text-[11px] min-[390px]:text-[12px] sm:text-[15.5px] md:text-[12px] lg:text-[15.5px] xl:text-[19px] leading-none transition-opacity duration-200">
            {phase === 'code' ? (
              currentSnippet.tokens.map((tok, i) => (
                <span
                  key={i}
                  className={
                    tok.tone === 'keyword'
                      ? 'hero-code-keyword text-[#22D3EE]'
                      : tok.tone === 'accent'
                        ? 'text-[#FF5A5F]'
                        : tok.tone === 'muted'
                          ? 'hero-code-muted text-zinc-400'
                          : 'hero-code-ink text-white'
                  }
                >
                  {tok.text}
                </span>
              ))
            ) : (
              <span className="hero-code-scramble text-[#22D3EE]/85">{displayText}</span>
            )}
            <span className="hero-code-caret ml-1 inline-block h-[0.95em] w-[2px] rounded-full bg-[#22D3EE] align-baseline" />
          </span>
        ) : (
          <span className="inline-block transition-opacity duration-200">{displayText}</span>
        )}
      </span>
    </span>
  );
}
