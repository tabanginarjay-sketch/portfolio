'use client';

import React, { useEffect, useRef, useState } from 'react';

interface CodeSnippet {
  raw: string;
  tokens: Array<{ text: string; tone: 'keyword' | 'accent' | 'ink' | 'muted' }>;
}

// Curated developer expressions sized to fit cleanly inside "ARJAY"'s inline hero slot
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
    raw: '<ArJay dev />',
    tokens: [
      { text: '<', tone: 'keyword' },
      { text: 'ArJay', tone: 'accent' },
      { text: ' ', tone: 'muted' },
      { text: 'dev', tone: 'ink' },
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

const GLITCH_GLYPHS = '01<>/$#_=+-{}[]*!?;:ABCDEFGHIJKLMNOPQRSTUVWXYZ';

type Phase = 'name' | 'glitch-out' | 'morph-to-code' | 'code' | 'glitch-in' | 'morph-to-name';

function glitchGlyph(seed: number): string {
  return GLITCH_GLYPHS[Math.abs(seed) % GLITCH_GLYPHS.length];
}

export default function HeroGlitchName({ label = 'ARJAY' }: { label?: string }) {
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const [phase, setPhase] = useState<Phase>('name');
  const [displayText, setDisplayText] = useState<string>(label);
  const [snippetIdx, setSnippetIdx] = useState<number>(0);
  const isVisibleRef = useRef<boolean>(true);
  const triggerCycleRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setDisplayText(label);
  }, [label]);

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

      // Phase 1: Crisp chromatic slice glitch burst (~240ms)
      setPhase('glitch-out');
      let gStep = 0;
      const glitchFrames = 5;

      const tickGlitchOut = () => {
        if (cancelled) return;
        gStep += 1;
        let scrambled = '';
        for (let i = 0; i < label.length; i++) {
          const corrupt = (i + gStep) % 2 === 0 || gStep >= 4;
          scrambled += corrupt ? glitchGlyph(i * 17 + gStep * 29 + currentIndex * 7) : label[i];
        }
        setDisplayText(scrambled);

        if (gStep < glitchFrames) {
          schedule(tickGlitchOut, 46);
        } else {
          // Phase 2: Rapid digital decode into syntax-highlighted code (~300ms)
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
              } else if (i < locked + 3) {
                out += glitchGlyph(i * 11 + step * 19);
              } else {
                out += ' ';
              }
            }
            setDisplayText(out.trimEnd());

            if (step < steps) {
              schedule(tickToCode, 38);
            } else {
              // Phase 3: Clean syntax-highlighted inline code hold (2200ms)
              setDisplayText(target);
              setPhase('code');

              schedule(() => {
                if (cancelled) return;
                // Phase 4: Chromatic glitch snap back (~190ms)
                setPhase('glitch-in');
                let inStep = 0;
                const inFrames = 4;

                const tickGlitchIn = () => {
                  if (cancelled) return;
                  inStep += 1;
                  let scrambledBack = '';
                  for (let i = 0; i < label.length; i++) {
                    scrambledBack += glitchGlyph(i * 13 + inStep * 23 + 5);
                  }
                  setDisplayText(scrambledBack);

                  if (inStep < inFrames) {
                    schedule(tickGlitchIn, 44);
                  } else {
                    // Phase 5: Left-to-right lock back into "ARJAY" (~240ms)
                    const backSteps = 6;
                    let bStep = 0;
                    setPhase('morph-to-name');

                    const tickToName = () => {
                      if (cancelled) return;
                      bStep += 1;
                      const lockedName = Math.floor((bStep / backSteps) * label.length);
                      let outName = '';
                      for (let i = 0; i < label.length; i++) {
                        if (i < lockedName) {
                          outName += label[i];
                        } else {
                          outName += glitchGlyph(i * 11 + bStep * 9);
                        }
                      }
                      setDisplayText(outName);

                      if (bStep < backSteps) {
                        schedule(tickToName, 38);
                      } else {
                        setDisplayText(label);
                        setPhase('name');
                        cycleRunning = false;
                        const nextDelay = 4800 + Math.floor(Math.random() * 1100);
                        scheduleNextCycle(nextDelay);
                      }
                    };

                    tickToName();
                  }
                };

                tickGlitchIn();
              }, 2200);
            }
          };

          tickToCode();
        }
      };

      tickGlitchOut();
    };

    triggerCycleRef.current = () => {
      if (!cycleRunning && !cancelled) {
        clearAllTimers();
        runCycle();
      }
    };

    scheduleNextCycle(2400);

    return () => {
      cancelled = true;
      triggerCycleRef.current = null;
      clearAllTimers();
      observer.disconnect();
    };
  }, [label]);

  const currentSnippet = CODE_SNIPPETS[snippetIdx];
  const isCodeVisual = phase === 'morph-to-code' || phase === 'code';
  const isGlitchBurst = phase === 'glitch-out' || phase === 'glitch-in';

  return (
    <span
      ref={wrapperRef}
      onMouseEnter={() => {
        if (phase === 'name' && triggerCycleRef.current) {
          triggerCycleRef.current();
        }
      }}
      data-hero-glitch-phase={phase}
      className="hero-glitch-root relative inline-block align-baseline cursor-default"
    >
      {/* Screen-reader canonical text */}
      <span className="sr-only">{label}</span>

      {/* Invisible layout anchor strictly reserves exact display width & baseline (0 CLS!) */}
      <span aria-hidden="true" className="invisible select-none">
        {label}
      </span>

      {/* Active text layer — crisp electric cobalt-violet "ARJAY" at rest, glitch-to-code morph periodically & on hover */}
      <span
        aria-hidden="true"
        className="absolute inset-0 inline-flex items-center justify-center whitespace-nowrap"
      >
        {isCodeVisual ? (
          <span className="hero-inline-code normal-case inline-flex items-baseline self-center whitespace-pre border-b-2 border-sky-400/55 pb-1 font-mono font-semibold tracking-[-0.02em] text-[12px] min-[390px]:text-[14px] sm:text-[19px] md:text-[23px] lg:text-[25px] xl:text-[28px] 2xl:text-[32px] leading-none transition-opacity duration-150">
            {phase === 'code' ? (
              currentSnippet.tokens.map((tok, i) => (
                <span
                  key={i}
                  className={
                    tok.tone === 'keyword'
                      ? 'hero-code-keyword text-sky-400'
                      : tok.tone === 'accent'
                        ? 'text-violet-400'
                        : tok.tone === 'muted'
                          ? 'hero-code-muted text-zinc-400'
                          : 'hero-code-ink text-white'
                  }
                >
                  {tok.text}
                </span>
              ))
            ) : (
              <span className="hero-code-scramble text-sky-400">{displayText}</span>
            )}
            <span className="hero-code-caret ml-1 inline-block h-[0.95em] w-[3px] rounded-full bg-sky-400 align-baseline" />
          </span>
        ) : (
          <span className={`relative inline-block ${isGlitchBurst ? 'hero-glitch-core' : ''}`}>
            <span className={isGlitchBurst ? 'hero-glitch-text text-white' : 'ip-gradient-text'}>
              {displayText}
            </span>
            {isGlitchBurst && (
              <>
                <span
                  aria-hidden="true"
                  className="hero-glitch-slice-cyan pointer-events-none absolute inset-0 select-none text-sky-400"
                >
                  {displayText}
                </span>
                <span
                  aria-hidden="true"
                  className="hero-glitch-slice-red pointer-events-none absolute inset-0 select-none text-violet-400"
                >
                  {displayText}
                </span>
              </>
            )}
          </span>
        )}
      </span>
    </span>
  );
}
