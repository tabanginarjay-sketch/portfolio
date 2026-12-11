'use client';

import React, { useEffect, useRef, useState } from 'react';
import { playNameHologramPulse } from '../lib/portraitSoundFx';

interface CodeSnippet {
  raw: string;
  tokens: Array<{ text: string; tone: 'keyword' | 'accent' | 'ink' | 'muted' }>;
}

// Punchy developer HUD expressions sized to sit cleanly inside "ARJAY"'s exact hero width (0 CLS!)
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
    raw: 'build(web, app);',
    tokens: [
      { text: 'build', tone: 'accent' },
      { text: '(', tone: 'keyword' },
      { text: 'web', tone: 'ink' },
      { text: ', ', tone: 'muted' },
      { text: 'app', tone: 'ink' },
      { text: ');', tone: 'keyword' },
    ],
  },
  {
    raw: 'ship("2026");',
    tokens: [
      { text: 'ship', tone: 'accent' },
      { text: '(', tone: 'keyword' },
      { text: '"2026"', tone: 'ink' },
      { text: ');', tone: 'keyword' },
    ],
  },
];

const GLITCH_GLYPHS = '01<>/$#_=+-{}[]*!?;:ABCDEFGHIJKLMNOPQRSTUVWXYZ';

type Phase = 'name' | 'glitch-out' | 'morph-to-code' | 'code' | 'glitch-in' | 'morph-to-name';

function glitchGlyph(seed: number): string {
  return GLITCH_GLYPHS[Math.abs(seed) % GLITCH_GLYPHS.length];
}

export default function HeroGlitchName({
  label = 'ARJAY',
  soundEnabled = true,
}: {
  label?: string;
  soundEnabled?: boolean;
}) {
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const [phase, setPhase] = useState<Phase>('name');
  const [displayText, setDisplayText] = useState<string>(label);
  const [snippetIdx, setSnippetIdx] = useState<number>(0);
  const [lockFlash, setLockFlash] = useState<boolean>(false);
  const [hoveredChar, setHoveredChar] = useState<number | null>(null);
  const isVisibleRef = useRef<boolean>(true);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const triggerCycleRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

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
          scheduleNextCycle(1600);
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

      // Phase 1: Intense RGB Hologram Chromatic Split + Laser Scanline (~260ms)
      setPhase('glitch-out');
      let gStep = 0;
      const glitchFrames = 6;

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
          schedule(tickGlitchOut, 42);
        } else {
          // Phase 2: Rapid matrix decode into glowing Cyber-HUD Code Pill (~280ms)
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
              schedule(tickToCode, 35);
            } else {
              // Phase 3: Glowing Holographic Terminal Code HUD hold (2100ms)
              setDisplayText(target);
              setPhase('code');

              schedule(() => {
                if (cancelled) return;
                // Phase 4: Chromatic RGB hologram tear back (~180ms)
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
                    schedule(tickGlitchIn, 42);
                  } else {
                    // Phase 5: Left-to-right cyber lock back into flowing plasma "ARJAY" (~220ms)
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
                        schedule(tickToName, 36);
                      } else {
                        setDisplayText(label);
                        setPhase('name');
                        setLockFlash(true);
                        schedule(() => setLockFlash(false), 420);
                        cycleRunning = false;
                        const nextDelay = 3600 + Math.floor(Math.random() * 900);
                        scheduleNextCycle(nextDelay);
                      }
                    };

                    tickToName();
                  }
                };

                tickGlitchIn();
              }, 2100);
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

    scheduleNextCycle(2200);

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
  const isMorphToName = phase === 'morph-to-name';

  return (
    <span
      ref={wrapperRef}
      onClick={() => {
        if (soundEnabledRef.current) playNameHologramPulse();
        if (triggerCycleRef.current) triggerCycleRef.current();
      }}
      onMouseLeave={() => setHoveredChar(null)}
      data-hero-glitch-phase={phase}
      title="Click to trigger cyber-hologram decode"
      className="hero-glitch-root relative inline-block align-baseline cursor-pointer group/name"
    >
      {/* Screen-reader canonical text */}
      <span className="sr-only">{label}</span>

      {/* Ambient electric plasma radial glow strictly behind ARJAY (pure gradient, ZERO blur filter cost!) */}
      <span
        aria-hidden="true"
        className={`arjay-plasma-aura pointer-events-none absolute -inset-x-6 -inset-y-2 rounded-full transition-opacity duration-300 ${
          isGlitchBurst || lockFlash
            ? 'opacity-100 scale-105'
            : 'opacity-75 group-hover/name:opacity-100'
        }`}
      />

      {/* Invisible layout anchor strictly reserves exact display width & baseline (0 CLS!) */}
      <span aria-hidden="true" className="invisible select-none">
        {label}
      </span>

      {/* Active visual layer */}
      <span
        aria-hidden="true"
        className="absolute inset-0 inline-flex items-center justify-center whitespace-nowrap"
      >
        {isCodeVisual ? (
          /* Glowing Holographic Glass Terminal HUD Pill */
          <span className="arjay-hud-pill normal-case relative inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl border whitespace-pre font-mono font-semibold tracking-[-0.02em] text-[11px] min-[390px]:text-[13px] sm:text-[17px] md:text-[20px] lg:text-[22px] xl:text-[25px] 2xl:text-[28px] leading-none overflow-hidden">
            {/* Holographic scan sheen across the HUD chip */}
            <span aria-hidden="true" className="arjay-hud-scan pointer-events-none absolute inset-0" />
            {/* Live cyan/emerald indicator LED */}
            <span className="relative z-10 w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.95)] shrink-0 animate-pulse" />
            <span className="relative z-10 inline-flex items-baseline">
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
                <span className="hero-code-scramble text-cyan-300">{displayText}</span>
              )}
              <span className="hero-code-caret ml-1 inline-block h-[0.95em] w-[3px] rounded-full bg-cyan-400 align-baseline shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
            </span>
          </span>
        ) : (
          /* Flowing Liquid-Plasma Chrome "ARJAY" + Per-Letter Wave + 3-Channel Hologram Split */
          <span
            className={`relative inline-flex items-baseline ${
              isGlitchBurst ? 'hero-glitch-core' : ''
            } ${lockFlash ? 'arjay-lock-flash' : ''}`}
          >
            {isGlitchBurst || isMorphToName ? (
              <span className={isGlitchBurst ? 'hero-glitch-text text-white' : 'arjay-plasma-text'}>
                {displayText}
              </span>
            ) : (
              label.split('').map((ch, idx) => {
                const dist = hoveredChar === null ? 99 : Math.abs(hoveredChar - idx);
                const liftClass =
                  dist === 0
                    ? '-translate-y-2 scale-[1.09] brightness-125'
                    : dist === 1
                      ? '-translate-y-1 scale-[1.03]'
                      : '';
                return (
                  <span
                    key={idx}
                    onMouseEnter={() => setHoveredChar(idx)}
                    className={`arjay-plasma-text inline-block transition-transform duration-200 ease-out ${liftClass}`}
                  >
                    {ch}
                  </span>
                );
              })
            )}

            {/* Holographic Laser Scanline slicing horizontally during glitch burst */}
            {isGlitchBurst && (
              <>
                <span
                  aria-hidden="true"
                  className="hero-glitch-slice-cyan pointer-events-none absolute inset-0 select-none text-cyan-400"
                >
                  {displayText}
                </span>
                <span
                  aria-hidden="true"
                  className="hero-glitch-slice-red pointer-events-none absolute inset-0 select-none text-fuchsia-400"
                >
                  {displayText}
                </span>
                <span
                  aria-hidden="true"
                  className="arjay-laser-beam pointer-events-none absolute inset-x-[-6%] h-[3px] rounded-full bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_16px_rgba(56,189,248,0.95)]"
                />
              </>
            )}
          </span>
        )}
      </span>
    </span>
  );
}
