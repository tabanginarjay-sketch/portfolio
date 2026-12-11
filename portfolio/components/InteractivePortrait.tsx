'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles, Eye, Smile, Zap } from 'lucide-react';

export type PortraitFrameKey =
  | 'rest'
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'upleft'
  | 'upright'
  | 'downleft'
  | 'downright'
  | 'closed'
  | 'smile'
  | 'ouch';

const PORTRAIT_FRAMES: Record<PortraitFrameKey, string> = {
  rest: '/images/portrait/rest.webp',
  left: '/images/portrait/left.webp',
  right: '/images/portrait/right.webp',
  up: '/images/portrait/up.webp',
  down: '/images/portrait/down.webp',
  upleft: '/images/portrait/upleft.webp',
  upright: '/images/portrait/upright.webp',
  downleft: '/images/portrait/downleft.webp',
  downright: '/images/portrait/downright.webp',
  closed: '/images/portrait/closed.webp',
  smile: '/images/portrait/smile.webp',
  ouch: '/images/portrait/ouch.webp',
};

const FRAME_LABELS: Record<PortraitFrameKey, string> = {
  rest: 'CENTER',
  left: 'LOOK · W',
  right: 'LOOK · E',
  up: 'LOOK · N',
  down: 'LOOK · S',
  upleft: 'LOOK · NW',
  upright: 'LOOK · NE',
  downleft: 'LOOK · SW',
  downright: 'LOOK · SE',
  closed: 'BLINK',
  smile: 'SMILE',
  ouch: 'OUCH!',
};

interface InteractivePortraitProps {
  theme: 'dark' | 'light';
  className?: string;
}

interface RippleWave {
  id: number;
  x: number;
  y: number;
  kind: 'smile' | 'ouch';
}

function resolveGazeFrame(nx: number, ny: number): PortraitFrameKey {
  const dist = Math.hypot(nx, ny);
  if (dist < 0.16) return 'rest';

  const angle = Math.atan2(ny, nx) * (180 / Math.PI); // -180..180, 0 = right, -90 = up, 90 = down
  if (angle >= -22.5 && angle < 22.5) return 'right';
  if (angle >= 22.5 && angle < 67.5) return 'downright';
  if (angle >= 67.5 && angle < 112.5) return 'down';
  if (angle >= 112.5 && angle < 157.5) return 'downleft';
  if (angle >= 157.5 || angle < -157.5) return 'left';
  if (angle >= -157.5 && angle < -112.5) return 'upleft';
  if (angle >= -112.5 && angle < -67.5) return 'up';
  return 'upright';
}

export default function InteractivePortrait({
  theme,
  className = '',
}: InteractivePortraitProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const lightSpotRef = useRef<HTMLDivElement | null>(null);

  const [activeFrame, setActiveFrame] = useState<PortraitFrameKey>('rest');
  const [overrideExpression, setOverrideExpression] = useState<PortraitFrameKey | null>(null);
  const [isBlinking, setIsBlinking] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [reactionTag, setReactionTag] = useState<string | null>(null);
  const [ripples, setRipples] = useState<RippleWave[]>([]);
  const [wobbleKey, setWobbleKey] = useState(0);
  const [loadedCount, setLoadedCount] = useState(1);

  const reducedMotionRef = useRef(false);
  const targetRef = useRef({ nx: 0, ny: 0 });
  const currentRef = useRef({ nx: 0, ny: 0 });
  const rafRef = useRef<number | null>(null);
  const pokeTimesRef = useRef<number[]>([]);
  const overrideTimerRef = useRef<number | null>(null);
  const tagTimerRef = useRef<number | null>(null);
  const isHoveredRef = useRef(false);
  const overrideRef = useRef<PortraitFrameKey | null>(null);

  useEffect(() => {
    isHoveredRef.current = isHovered;
  }, [isHovered]);

  useEffect(() => {
    overrideRef.current = overrideExpression;
  }, [overrideExpression]);

  // Preload all 12 lightweight WebP frames once on mount so frame switching is 0ms instant
  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let count = 0;
    const keys = Object.keys(PORTRAIT_FRAMES) as PortraitFrameKey[];
    keys.forEach((key) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.onload = () => {
        count += 1;
        setLoadedCount(count);
      };
      img.src = PORTRAIT_FRAMES[key];
    });

    return () => {
      if (overrideTimerRef.current) window.clearTimeout(overrideTimerRef.current);
      if (tagTimerRef.current) window.clearTimeout(tagTimerRef.current);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Natural idle blinking every 3.6s - 6.2s
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let timeoutId: number;
    let closeId: number;

    const scheduleBlink = () => {
      const waitMs = 3400 + Math.random() * 2800;
      timeoutId = window.setTimeout(() => {
        if (!overrideRef.current && !document.hidden) {
          setIsBlinking(true);
          closeId = window.setTimeout(() => {
            setIsBlinking(false);
            scheduleBlink();
          }, 145);
        } else {
          scheduleBlink();
        }
      }, waitMs);
    };

    scheduleBlink();
    return () => {
      window.clearTimeout(timeoutId);
      window.clearTimeout(closeId);
    };
  }, []);

  // Smooth spring-interpolated head tilt & gaze loop (auto-pauses when settled to save GPU/battery)
  const startAnimationLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    const tick = () => {
      const cur = currentRef.current;
      const tgt = targetRef.current;
      const ease = 0.14;

      cur.nx += (tgt.nx - cur.nx) * ease;
      cur.ny += (tgt.ny - cur.ny) * ease;

      const settled = Math.abs(tgt.nx - cur.nx) < 0.004 && Math.abs(tgt.ny - cur.ny) < 0.004;
      if (settled) {
        cur.nx = tgt.nx;
        cur.ny = tgt.ny;
      }

      if (tiltRef.current && !reducedMotionRef.current) {
        const rotY = cur.nx * 7.5;
        const rotX = -cur.ny * 6.5;
        const tx = cur.nx * 5;
        const ty = cur.ny * 4;
        tiltRef.current.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      }

      if (lightSpotRef.current) {
        const lx = 50 + cur.nx * 36;
        const ly = 45 + cur.ny * 36;
        lightSpotRef.current.style.background = `radial-gradient(circle at ${lx.toFixed(1)}% ${ly.toFixed(1)}%, rgba(99, 102, 241, 0.28) 0%, rgba(168, 85, 247, 0.14) 36%, transparent 70%)`;
      }

      if (!overrideRef.current) {
        if (isHoveredRef.current && Math.hypot(cur.nx, cur.ny) < 0.42) {
          setActiveFrame((prev) => (prev === 'smile' ? prev : 'smile'));
        } else {
          const next = resolveGazeFrame(cur.nx, cur.ny);
          setActiveFrame((prev) => (prev === next ? prev : next));
        }
      }

      if (!settled) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, []);

  // Track cursor across hero / viewport (desktop fine pointer)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFinePointer) return;

    const handlePointerMove = (e: PointerEvent) => {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      // Pause tracking when scrolled completely past hero
      if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;

      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.44;
      const radiusX = Math.max(rect.width * 1.45, 280);
      const radiusY = Math.max(rect.height * 1.35, 260);
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / radiusX));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / radiusY));

      targetRef.current = { nx, ny };
      startAnimationLoop();
    };

    const handleMouseLeaveWindow = () => {
      targetRef.current = { nx: 0, ny: 0 };
      startAnimationLoop();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeaveWindow);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handleMouseLeaveWindow);
    };
  }, [startAnimationLoop]);

  const triggerTemporaryExpression = useCallback(
    (expr: PortraitFrameKey, label: string, durationMs = 1150, rippleCoords?: { x: number; y: number }) => {
      if (overrideTimerRef.current) window.clearTimeout(overrideTimerRef.current);
      if (tagTimerRef.current) window.clearTimeout(tagTimerRef.current);

      setOverrideExpression(expr);
      setReactionTag(label);
      setWobbleKey((k) => k + 1);

      if (rippleCoords) {
        const waveId = Date.now() + Math.random();
        setRipples((prev) => [
          ...prev.slice(-3),
          {
            id: waveId,
            x: rippleCoords.x,
            y: rippleCoords.y,
            kind: expr === 'ouch' ? 'ouch' : 'smile',
          },
        ]);
        window.setTimeout(() => {
          setRipples((prev) => prev.filter((r) => r.id !== waveId));
        }, 720);
      }

      overrideTimerRef.current = window.setTimeout(() => {
        setOverrideExpression(null);
        overrideTimerRef.current = null;
      }, durationMs);

      tagTimerRef.current = window.setTimeout(() => {
        setReactionTag(null);
        tagTimerRef.current = null;
      }, durationMs + 250);
    },
    []
  );

  // Click / Tap interaction (single click = friendly smile / greet, rapid pokes = playful "Aray ko!" ouch!)
  const handlePortraitInteract = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = ((e.clientX - rect.left) / rect.width) * 100;
    const ry = ((e.clientY - rect.top) / rect.height) * 100;

    const now = Date.now();
    pokeTimesRef.current = [...pokeTimesRef.current.filter((t) => now - t < 1600), now];
    const pokeCount = pokeTimesRef.current.length;

    if (pokeCount >= 2) {
      triggerTemporaryExpression(
        'ouch',
        pokeCount >= 4 ? 'Easy there! 😅' : 'Ouch! Easy poke 😄',
        1100,
        { x: rx, y: ry }
      );
    } else {
      triggerTemporaryExpression('smile', 'Hey there! 👋', 1200, { x: rx, y: ry });
    }
  };

  // Touch drag tracking for mobile / tablet screens
  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    const el = stageRef.current;
    if (!touch || !el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.45;
    const nx = Math.max(-1, Math.min(1, (touch.clientX - cx) / (rect.width * 0.75)));
    const ny = Math.max(-1, Math.min(1, (touch.clientY - cy) / (rect.height * 0.75)));
    targetRef.current = { nx, ny };
    startAnimationLoop();
  };

  const handleTouchEnd = () => {
    targetRef.current = { nx: 0, ny: 0 };
    startAnimationLoop();
  };

  const displayedKey: PortraitFrameKey =
    overrideExpression ?? (isBlinking ? 'closed' : activeFrame);

  const isLight = theme === 'light';

  return (
    <div
      ref={stageRef}
      className={`relative flex flex-col items-center select-none ${className}`}
    >
      {/* Dimensional Ambient Electric Blue + Violet Studio Backlight */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-6 sm:-inset-10 rounded-full blur-3xl transition-opacity duration-500 ${
          isLight
            ? 'bg-[radial-gradient(circle_at_35%_30%,rgba(59,130,246,0.22),rgba(139,92,246,0.16)_52%,transparent_75%)] opacity-85'
            : 'bg-[radial-gradient(circle_at_35%_30%,rgba(59,130,246,0.34),rgba(139,92,246,0.26)_52%,transparent_74%)] opacity-90'
        }`}
      />

      {/* Main 3D Tilt Interactive Portrait Card */}
      <div
        ref={tiltRef}
        onMouseEnter={() => {
          setIsHovered(true);
          startAnimationLoop();
        }}
        onMouseLeave={() => {
          setIsHovered(false);
          startAnimationLoop();
        }}
        onClick={handlePortraitInteract}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        role="button"
        tabIndex={0}
        aria-label="Interactive portrait of Ar-jay Tabangin. Move cursor or touch to track eyes, click or tap to trigger facial expressions."
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerTemporaryExpression('smile', 'Nice to meet you! 👋', 1200, { x: 50, y: 50 });
          }
        }}
        className={`group relative w-[256px] min-[390px]:w-[282px] sm:w-[330px] md:w-[345px] lg:w-[375px] xl:w-[405px] aspect-square rounded-[28px] sm:rounded-[34px] overflow-hidden cursor-pointer transition-shadow duration-300 will-change-transform ${
          isLight
            ? 'bg-[#0B0D14] border-2 border-indigo-500/35 shadow-[0_24px_65px_-16px_rgba(37,99,235,0.28),0_0_0_1px_rgba(139,92,246,0.15)] hover:border-violet-500/70'
            : 'bg-[#0B0D14] border border-indigo-400/30 shadow-[0_28px_80px_-16px_rgba(59,130,246,0.35),0_0_48px_-14px_rgba(139,92,246,0.35)] hover:border-violet-400/70'
        } ${overrideExpression === 'ouch' ? 'portrait-poke-shake' : ''}`}
      >
        {/* Top Neon Rim Gradient Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[2px] bg-gradient-to-r from-blue-500 via-violet-400 to-fuchsia-500 opacity-85"
        />

        {/* Base Neutral Frame underneath + Instant Active Frame on top (Zero flicker!) */}
        <img
          src={PORTRAIT_FRAMES.rest}
          alt=""
          aria-hidden="true"
          width={640}
          height={640}
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover object-top pointer-events-none"
        />
        <img
          key={wobbleKey > 0 && overrideExpression ? `expr-${wobbleKey}` : 'gaze'}
          src={PORTRAIT_FRAMES[displayedKey]}
          alt="Interactive portrait of Ar-jay Tabangin"
          width={640}
          height={640}
          draggable={false}
          className={`relative z-10 h-full w-full object-cover object-top pointer-events-none transition-transform duration-150 ${
            overrideExpression === 'ouch'
              ? 'scale-[1.03]'
              : overrideExpression === 'smile'
                ? 'scale-[1.015]'
                : 'scale-100'
          }`}
        />

        {/* Dynamic Cursor-Following Electric Blue / Violet Rim Lighting Overlay */}
        <div
          ref={lightSpotRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 mix-blend-screen transition-opacity duration-300"
        />

        {/* Subtle Bottom Vignette for Clean HUD Contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-24 bg-gradient-to-t from-[#06070D]/90 via-[#06070D]/35 to-transparent"
        />

        {/* Click / Poke Liquid Shockwave Ripples */}
        {ripples.map((r) => (
          <span
            key={r.id}
            aria-hidden="true"
            style={{ left: `${r.x}%`, top: `${r.y}%` }}
            className={`portrait-ripple-ring pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
              r.kind === 'ouch'
                ? 'border-fuchsia-400 shadow-[0_0_24px_rgba(217,70,239,0.75)]'
                : 'border-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.75)]'
            }`}
          />
        ))}

        {/* Top-Left / Top-Right Engineering HUD Telemetry (Inspired by Video 2) */}
        <div className="pointer-events-none absolute inset-x-3.5 top-3.5 z-30 flex items-center justify-between gap-2 text-[9.5px] sm:text-[10px] font-mono tracking-wider uppercase">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-blue-200/95">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
            <span>LIVE // 01</span>
          </span>
          <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-violet-400/30 text-violet-200">
            {FRAME_LABELS[displayedKey]}
          </span>
        </div>

        {/* Playful Floating Reaction Bubble on Click / Poke */}
        {reactionTag && (
          <div className="portrait-toast-pop pointer-events-none absolute left-1/2 bottom-12 z-30 -translate-x-1/2 whitespace-nowrap px-3.5 py-1.5 rounded-full bg-gradient-to-r from-blue-600/95 to-violet-600/95 text-white text-xs font-bold shadow-[0_10px_30px_rgba(99,102,241,0.5)] border border-white/25">
            {reactionTag}
          </div>
        )}

        {/* Bottom Subtle Interaction Prompt */}
        <div className="ip-portrait-hud pointer-events-none absolute inset-x-3.5 bottom-3 z-30 flex items-center justify-between text-[10px] font-mono text-zinc-200">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-violet-400" />
            <span className="hidden sm:inline">Move cursor · Click to react</span>
            <span className="sm:hidden">Drag or tap portrait</span>
          </span>
          <span className="text-sky-300">
            {loadedCount >= 12 ? '12 POSES' : `${loadedCount}/12`}
          </span>
        </div>
      </div>

      {/* Quick Expression Trigger Pills (Great for Touch/Mobile & Instant Demo!) */}
      <div className="relative z-30 mt-3.5 flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => triggerTemporaryExpression('smile', 'Nice to meet you! 👋', 1400, { x: 50, y: 45 })}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer active:scale-95 ${
            isLight
              ? 'bg-white/90 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200/90 shadow-xs'
              : 'bg-white/[0.05] hover:bg-blue-500/20 text-zinc-200 hover:text-white border border-white/10 hover:border-blue-400/45'
          }`}
        >
          <Smile className="w-3.5 h-3.5 text-sky-400" />
          <span>Smile</span>
        </button>

        <button
          type="button"
          onClick={() => triggerTemporaryExpression('closed', 'Blink ✨', 320)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer active:scale-95 ${
            isLight
              ? 'bg-white/90 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200/90 shadow-xs'
              : 'bg-white/[0.05] hover:bg-indigo-500/20 text-zinc-200 hover:text-white border border-white/10 hover:border-indigo-400/45'
          }`}
        >
          <Eye className="w-3.5 h-3.5 text-indigo-400" />
          <span>Blink</span>
        </button>

        <button
          type="button"
          onClick={() => triggerTemporaryExpression('ouch', 'Ouch! Easy poke 😄', 1200, { x: 50, y: 42 })}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer active:scale-95 ${
            isLight
              ? 'bg-white/90 hover:bg-violet-50 text-slate-700 hover:text-violet-700 border border-slate-200/90 shadow-xs'
              : 'bg-white/[0.05] hover:bg-violet-500/20 text-zinc-200 hover:text-white border border-white/10 hover:border-violet-400/45'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-fuchsia-400" />
          <span>Poke</span>
        </button>
      </div>
    </div>
  );
}
