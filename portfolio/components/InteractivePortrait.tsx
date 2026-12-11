'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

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

// Transparent alpha-matted studio cutouts so the portrait seamlessly adapts to Dark & Light Mode studio backdrops
const PORTRAIT_FRAMES: Record<PortraitFrameKey, string> = {
  rest: '/images/portrait/cutout/rest.webp',
  left: '/images/portrait/cutout/left.webp',
  right: '/images/portrait/cutout/right.webp',
  up: '/images/portrait/cutout/up.webp',
  down: '/images/portrait/cutout/down.webp',
  upleft: '/images/portrait/cutout/upleft.webp',
  upright: '/images/portrait/cutout/upright.webp',
  downleft: '/images/portrait/cutout/downleft.webp',
  downright: '/images/portrait/cutout/downright.webp',
  closed: '/images/portrait/cutout/closed.webp',
  smile: '/images/portrait/cutout/smile.webp',
  ouch: '/images/portrait/cutout/ouch.webp',
};

interface InteractivePortraitProps {
  theme: 'dark' | 'light';
  className?: string;
}

interface RippleWave {
  id: number;
  x: number;
  y: number;
}

function resolveGazeFrame(nx: number, ny: number): PortraitFrameKey {
  const dist = Math.hypot(nx, ny);
  if (dist < 0.16) return 'rest';

  const angle = Math.atan2(ny, nx) * (180 / Math.PI);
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
  const [ripples, setRipples] = useState<RippleWave[]>([]);
  const [wobbleKey, setWobbleKey] = useState(0);

  const reducedMotionRef = useRef(false);
  const targetRef = useRef({ nx: 0, ny: 0 });
  const currentRef = useRef({ nx: 0, ny: 0 });
  const rafRef = useRef<number | null>(null);
  const pokeTimesRef = useRef<number[]>([]);
  const overrideTimerRef = useRef<number | null>(null);
  const isHoveredRef = useRef(false);
  const overrideRef = useRef<PortraitFrameKey | null>(null);
  const isLightRef = useRef(theme === 'light');

  useEffect(() => {
    isHoveredRef.current = isHovered;
  }, [isHovered]);

  useEffect(() => {
    overrideRef.current = overrideExpression;
  }, [overrideExpression]);

  useEffect(() => {
    isLightRef.current = theme === 'light';
  }, [theme]);

  // Preload all 12 lightweight transparent WebP frames once on mount for 0ms instant switching
  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const keys = Object.keys(PORTRAIT_FRAMES) as PortraitFrameKey[];
    keys.forEach((key) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = PORTRAIT_FRAMES[key];
    });

    return () => {
      if (overrideTimerRef.current) window.clearTimeout(overrideTimerRef.current);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Natural quiet idle blinking every 3.5s - 6.2s
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let timeoutId: number;
    let closeId: number;

    const scheduleBlink = () => {
      const waitMs = 3500 + Math.random() * 2700;
      timeoutId = window.setTimeout(() => {
        if (!overrideRef.current && !document.hidden) {
          setIsBlinking(true);
          closeId = window.setTimeout(() => {
            setIsBlinking(false);
            scheduleBlink();
          }, 140);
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

  // Smooth spring-interpolated head tilt & gaze tracking (auto-sleeps when settled for 0% idle CPU)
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
        const rotY = cur.nx * 7;
        const rotX = -cur.ny * 6;
        const tx = cur.nx * 4.5;
        const ty = cur.ny * 3.5;
        tiltRef.current.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      }

      if (lightSpotRef.current) {
        const lx = 50 + cur.nx * 36;
        const ly = 42 + cur.ny * 34;
        if (isLightRef.current) {
          lightSpotRef.current.style.background = `radial-gradient(circle at ${lx.toFixed(1)}% ${ly.toFixed(1)}%, rgba(255, 255, 255, 0.85) 0%, rgba(199, 210, 254, 0.28) 42%, transparent 72%)`;
        } else {
          lightSpotRef.current.style.background = `radial-gradient(circle at ${lx.toFixed(1)}% ${ly.toFixed(1)}%, rgba(99, 102, 241, 0.26) 0%, rgba(56, 189, 248, 0.12) 40%, transparent 70%)`;
        }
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

  // Track desktop cursor across viewport while Hero is visible
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFinePointer) return;

    const handlePointerMove = (e: PointerEvent) => {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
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
    (expr: PortraitFrameKey, durationMs = 950, rippleCoords?: { x: number; y: number }) => {
      if (overrideTimerRef.current) window.clearTimeout(overrideTimerRef.current);

      setOverrideExpression(expr);
      setWobbleKey((k) => k + 1);

      if (rippleCoords) {
        const waveId = Date.now() + Math.random();
        setRipples((prev) => [...prev.slice(-2), { id: waveId, x: rippleCoords.x, y: rippleCoords.y }]);
        window.setTimeout(() => {
          setRipples((prev) => prev.filter((r) => r.id !== waveId));
        }, 680);
      }

      overrideTimerRef.current = window.setTimeout(() => {
        setOverrideExpression(null);
        overrideTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  // Organic non-verbal click / tap interaction (single tap = warm smile, rapid poke = brief wince + subtle ripple)
  const handlePortraitInteract = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = ((e.clientX - rect.left) / rect.width) * 100;
    const ry = ((e.clientY - rect.top) / rect.height) * 100;

    const now = Date.now();
    pokeTimesRef.current = [...pokeTimesRef.current.filter((t) => now - t < 1500), now];

    if (pokeTimesRef.current.length >= 2) {
      triggerTemporaryExpression('ouch', 900, { x: rx, y: ry });
    } else {
      triggerTemporaryExpression('smile', 1050, { x: rx, y: ry });
    }
  };

  // Touch drag gaze tracking for mobile & tablet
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
      {/* Subtle Adaptive Studio Ambient Glow behind Portrait */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-6 sm:-inset-10 rounded-full blur-3xl transition-all duration-500 ${
          isLight
            ? 'bg-[radial-gradient(circle_at_45%_35%,rgba(147,197,253,0.32),rgba(199,210,254,0.22)_54%,transparent_76%)] opacity-90'
            : 'bg-[radial-gradient(circle_at_45%_35%,rgba(59,130,246,0.24),rgba(99,102,241,0.18)_54%,transparent_76%)] opacity-90'
        }`}
      />

      {/* Clean Adaptive Studio Portrait Frame (Zero AI HUD clutter, background transforms smoothly with theme!) */}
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
        aria-label="Interactive portrait of Ar-jay Tabangin. Move cursor or touch to track eyes, click or tap to react."
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerTemporaryExpression('smile', 1050, { x: 50, y: 50 });
          }
        }}
        className={`ip-portrait-stage group relative w-[264px] min-[390px]:w-[290px] sm:w-[340px] md:w-[360px] lg:w-[390px] xl:w-[416px] aspect-square rounded-[28px] sm:rounded-[34px] overflow-hidden cursor-pointer transition-[background,border-color,box-shadow] duration-500 will-change-transform ${
          isLight
            ? 'border border-slate-200/95 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18),0_0_0_1px_rgba(255,255,255,0.8)_inset] hover:border-indigo-300'
            : 'border border-white/15 shadow-[0_28px_80px_-20px_rgba(0,0,0,0.85),0_0_48px_-16px_rgba(99,102,241,0.28)] hover:border-indigo-400/55'
        } ${overrideExpression === 'ouch' ? 'portrait-poke-shake' : ''}`}
        style={{
          background: isLight
            ? 'radial-gradient(circle at 50% 24%, #ffffff 0%, #eef2f9 58%, #dce4f3 100%)'
            : 'radial-gradient(circle at 50% 24%, #1a1f34 0%, #0d101c 58%, #070911 100%)',
        }}
      >
        {/* Adaptive Cursor-Reactive Studio Key Light behind Subject */}
        <div
          ref={lightSpotRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
        />

        {/* Transparent Alpha-Matted Studio Cutout Portrait (Seamless Dark & Light Mode Backdrop!) */}
        <img
          src={PORTRAIT_FRAMES[displayedKey]}
          alt="Interactive portrait of Ar-jay Tabangin"
          width={640}
          height={640}
          draggable={false}
          className={`relative z-10 h-full w-full object-cover object-top pointer-events-none transition-transform duration-150 ${
            isLight
              ? 'drop-shadow-[0_12px_22px_rgba(15,23,42,0.16)]'
              : 'drop-shadow-[0_14px_26px_rgba(0,0,0,0.55)]'
          } ${
            overrideExpression === 'ouch'
              ? 'scale-[1.028]'
              : overrideExpression === 'smile'
                ? 'scale-[1.012]'
                : 'scale-100'
          }`}
        />

        {/* Subtle Bottom Edge Grounding Feather */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 h-14 transition-opacity duration-500 ${
            isLight
              ? 'bg-gradient-to-t from-[#dce4f3]/65 via-[#dce4f3]/15 to-transparent'
              : 'bg-gradient-to-t from-[#070911]/75 via-[#070911]/20 to-transparent'
          }`}
        />

        {/* Restrained Subtle Glass Ripple on Click / Poke (no noisy emoji banner!) */}
        {ripples.map((r) => (
          <span
            key={r.id}
            aria-hidden="true"
            style={{ left: `${r.x}%`, top: `${r.y}%` }}
            className={`portrait-ripple-ring pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 rounded-full border ${
              isLight ? 'border-indigo-500/45' : 'border-white/40'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
