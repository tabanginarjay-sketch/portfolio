'use client';

import React, { useEffect, useRef, useState } from 'react';

interface CodeSnippet {
  raw: string;
  tokens: Array<{ text: string; tone: 'keyword' | 'accent' | 'ink' | 'muted' }>;
}

// Curated developer expressions sized to fit cleanly inside "Ar-jay"'s inline hero slot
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
const GLITCH_GLYPHS = '01<>/$#_=+-{}[]*!?;:abcdefghijklmnopqrstuvwxyz';

type Phase = 'name' | 'glitch-out' | 'morph-to-code' | 'code' | 'glitch-in' | 'morph-to-name';

function glitchGlyph(seed: number): string {
  return GLITCH_GLYPHS[Math.abs(seed) % GLITCH_GLYPHS.length];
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

      // Phase 1: Crisp RGB chromatic slice glitch burst on "Ar-jay" (~260ms)
      setPhase('glitch-out');
      let gStep = 0;
      const glitchFrames = 5;

      const tickGlitchOut = () => {
        if (cancelled) return;
        gStep += 1;
        let scrambled = '';
        for (let i = 0; i < TARGET_NAME.length; i++) {
          // Progressively corrupt characters with hacker symbols
          const corrupt = (i + gStep) % 2 === 0 || gStep >= 4;
          scrambled += corrupt ? glitchGlyph(i * 17 + gStep * 29 + currentIndex * 7) : TARGET_NAME[i];
        }
        setDisplayText(scrambled);

        if (gStep < glitchFrames) {
          schedule(tickGlitchOut, 48);
        } else {
          // Phase 2: Rapid digital decode into syntax-highlighted code (~310ms)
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
              // Phase 3: Clean syntax-highlighted inline code hold (2250ms)
              setDisplayText(target);
              setPhase('code');

              schedule(() => {
                if (cancelled) return;
                // Phase 4: Brief chromatic glitch snap back into serif "Ar-jay" (~220ms)
                setPhase('glitch-in');
                let inStep = 0;
                const inFrames = 4;

                const tickGlitchIn = () => {
                  if (cancelled) return;
                  inStep += 1;
                  let scrambledBack = '';
                  for (let i = 0; i < TARGET_NAME.length; i++) {
                    scrambledBack += glitchGlyph(i * 13 + inStep * 23 + 5);
                  }
                  setDisplayText(scrambledBack);

                  if (inStep < inFrames) {
                    schedule(tickGlitchIn, 46);
                  } else {
                    // Phase 5: Crisp left-to-right lock into "Ar-jay" (~260ms)
                    const backSteps = 6;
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
                          outName += glitchGlyph(i * 11 + bStep * 9);
                        }
                      }
                      setDisplayText(outName);

                      if (bStep < backSteps) {
                        schedule(tickToName, 40);
                      } else {
                        setDisplayText(TARGET_NAME);
                        setPhase('name');
                        cycleRunning = false;
                        // Repeat every 5.0 - 6.0 seconds
                        const nextDelay = 5000 + Math.floor(Math.random() * 1000);
                        scheduleNextCycle(nextDelay);
                      }
                    };

                    tickToName();
                  }
                };

                tickGlitchIn();
              }, 2250);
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

    // Show pure "Ar-jay" first, then trigger the first glitch cycle at ~2.6s so visitors notice it right away
    scheduleNextCycle(2600);

    return () => {
      cancelled = true;
      triggerCycleRef.current = null;
      clearAllTimers();
      observer.disconnect();
    };
  }, []);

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
      className="hero-glitch-root relative inline-block align-baseline text-[#FF5A5F] cursor-default"
    >
      {/* Screen-reader canonical text (visually hidden) */}
      <span className="sr-only">{TARGET_NAME}</span>

      {/* Invisible layout anchor strictly reserves exact serif width & baseline (0 CLS) */}
      <span aria-hidden="true" className="invisible select-none">
        {TARGET_NAME}
      </span>

      {/* Active text layer — crisp single "Ar-jay" at rest, chromatic RGB slice glitch ONLY during burst transitions! */}
      <span
        aria-hidden="true"
        className="absolute inset-0 inline-flex items-baseline whitespace-nowrap"
      >
        {isCodeVisual ? (
          <span className="hero-inline-code inline-flex items-baseline self-center whitespace-pre border-b border-[#22D3EE]/35 pb-0.5 font-mono font-medium tracking-[-0.02em] text-[11px] min-[390px]:text-[12px] sm:text-[15.5px] md:text-[12px] lg:text-[15.5px] xl:text-[19px] leading-none transition-opacity duration-150">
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
              <span className="hero-code-scramble text-[#22D3EE]">{displayText}</span>
            )}
            <span className="hero-code-caret ml-1 inline-block h-[0.95em] w-[2px] rounded-full bg-[#22D3EE] align-baseline" />
          </span>
        ) : (
          <span className={`relative inline-block ${isGlitchBurst ? 'hero-glitch-core' : ''}`}>
            {displayText}
            {/* Chromatic RGB horizontal-slice glitch layers — mounted ONLY during the 240ms glitch burst (ZERO idle duplication!) */}
            {isGlitchBurst && (
              <>
                <span
                  aria-hidden="true"
                  className="hero-glitch-slice-cyan pointer-events-none absolute inset-0 select-none text-[#22D3EE]"
                >
                  {displayText}
                </span>
                <span
                  aria-hidden="true"
                  className="hero-glitch-slice-red pointer-events-none absolute inset-0 select-none text-[#FF5A5F]"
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
