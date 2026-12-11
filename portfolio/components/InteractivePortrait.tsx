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

// Crisp studio-lit portrait frames (0ms instant switch, zero crossfade ghosting)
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

  const reducedMotionRef = useRef(false);
  const targetRef = useRef({ nx: 0, ny: 0 });
  const currentRef = useRef({ nx: 0, ny: 0 });
  const rafRef = useRef<number | null>(null);
  const pokeTimesRef = useRef<number[]>([]);
  const overrideTimerRef = useRef<number | null>(null);
  const isHoveredRef = useRef(false);
  const overrideRef = useRef<PortraitFrameKey | null>(null);

  useEffect(() => {
    isHoveredRef.current = isHovered;
  }, [isHovered]);

  useEffect(() => {
    overrideRef.current = overrideExpression;
  }, [overrideExpression]);

  // Preload all lightweight WebP frames once on mount so instant frame swaps have 0ms latency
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

  // Natural quiet idle blinking every 3.4s - 6.2s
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

  // Original crisp 60fps interpolated 3D head tilt + instant 0ms pose switch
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
        lightSpotRef.current.style.background = `radial-gradient(circle at ${lx.toFixed(1)}% ${ly.toFixed(1)}%, rgba(99, 102, 241, 0.24) 0%, rgba(56, 189, 248, 0.11) 36%, transparent 70%)`;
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

  // Desktop cursor tracking across hero / viewport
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
    (expr: PortraitFrameKey, durationMs = 1000, rippleCoords?: { x: number; y: number }) => {
      if (overrideTimerRef.current) window.clearTimeout(overrideTimerRef.current);

      setOverrideExpression(expr);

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

  // Clean non-verbal click / poke reaction (single click = smile, rapid poke = brief wince + ripple)
  const handlePortraitInteract = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = ((e.clientX - rect.left) / rect.width) * 100;
    const ry = ((e.clientY - rect.top) / rect.height) * 100;

    const now = Date.now();
    pokeTimesRef.current = [...pokeTimesRef.current.filter((t) => now - t < 1600), now];

    if (pokeTimesRef.current.length >= 2) {
      triggerTemporaryExpression('ouch', 950, { x: rx, y: ry });
    } else {
      triggerTemporaryExpression('smile', 1100, { x: rx, y: ry });
    }
  };

  // Touch drag tracking for mobile / tablet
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
      {/* Subtle Ambient Studio Backlight */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-6 sm:-inset-10 rounded-full blur-3xl transition-opacity duration-500 ${
          isLight
            ? 'bg-[radial-gradient(circle_at_35%_30%,rgba(59,130,246,0.18),rgba(99,102,241,0.12)_52%,transparent_75%)] opacity-85'
            : 'bg-[radial-gradient(circle_at_35%_30%,rgba(59,130,246,0.28),rgba(99,102,241,0.22)_52%,transparent_74%)] opacity-90'
        }`}
      />

      {/* Crisp Studio Portrait Card — Original Instant 0ms Frame Switching */}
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
            triggerTemporaryExpression('smile', 1100, { x: 50, y: 50 });
          }
        }}
        className={`group relative w-[264px] min-[390px]:w-[290px] sm:w-[340px] md:w-[360px] lg:w-[390px] xl:w-[416px] aspect-square rounded-[28px] sm:rounded-[34px] overflow-hidden cursor-pointer bg-[#10131C] transition-shadow duration-300 will-change-transform ${
          isLight
            ? 'ring-[6px] ring-white/95 border border-slate-300/80 shadow-[0_26px_65px_-18px_rgba(15,23,42,0.24)] hover:border-indigo-400'
            : 'border border-white/15 shadow-[0_28px_80px_-18px_rgba(0,0,0,0.88),0_0_48px_-16px_rgba(99,102,241,0.3)] hover:border-indigo-400/60'
        } ${overrideExpression === 'ouch' ? 'portrait-poke-shake' : ''}`}
      >
        {/* Base neutral frame underneath + Instant 0ms active frame on top (zero flicker, zero ghosting) */}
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

        {/* Subtle Cursor-Following Rim Light */}
        <div
          ref={lightSpotRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 mix-blend-screen transition-opacity duration-300"
        />

        {/* Restrained Subtle Glass Ripple on Click / Poke */}
        {ripples.map((r) => (
          <span
            key={r.id}
            aria-hidden="true"
            style={{ left: `${r.x}%`, top: `${r.y}%` }}
            className="portrait-ripple-ring pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/45"
          />
        ))}
      </div>
    </div>
  );
}
