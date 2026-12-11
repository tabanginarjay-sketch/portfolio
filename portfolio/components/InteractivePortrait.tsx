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

// Crisp studio-lit multi-angle portrait frames (pre-mounted on GPU for zero-flicker transitions)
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

const FRAME_KEYS = Object.keys(PORTRAIT_FRAMES) as PortraitFrameKey[];

// Target angles (degrees) for each of the 8 compass gaze poses
const DIRECTION_CENTERS: { key: PortraitFrameKey; angle: number }[] = [
  { key: 'right', angle: 0 },
  { key: 'downright', angle: 45 },
  { key: 'down', angle: 90 },
  { key: 'downleft', angle: 135 },
  { key: 'left', angle: 180 },
  { key: 'upleft', angle: -135 },
  { key: 'up', angle: -90 },
  { key: 'upright', angle: -45 },
];

function angularDistanceDeg(a: number, b: number): number {
  let d = ((a - b + 540) % 360) - 180;
  return Math.abs(d);
}

/**
 * Hysteresis-stabilized gaze resolver:
 * Prevents rapid back-and-forth flickering when the cursor hovers near a 22.5° sector edge
 * or near the center deadzone, making gaze transitions feel calm and fluid.
 */
function resolveGazeFrameSmooth(
  nx: number,
  ny: number,
  prev: PortraitFrameKey
): PortraitFrameKey {
  const dist = Math.hypot(nx, ny);
  const centerExit = prev === 'rest' ? 0.2 : 0.13;
  if (dist < centerExit) return 'rest';

  const angle = Math.atan2(ny, nx) * (180 / Math.PI);

  // If already in a directional pose, require crossing past ±28.5° (6° hysteresis) to switch
  const prevSpec = DIRECTION_CENTERS.find((d) => d.key === prev);
  if (prevSpec && angularDistanceDeg(angle, prevSpec.angle) < 28.5) {
    return prev;
  }

  let best: PortraitFrameKey = 'rest';
  let minDiff = Infinity;
  for (const d of DIRECTION_CENTERS) {
    const diff = angularDistanceDeg(angle, d.angle);
    if (diff < minDiff) {
      minDiff = diff;
      best = d.key;
    }
  }
  return best;
}

interface InteractivePortraitProps {
  theme: 'dark' | 'light';
  className?: string;
}

interface RippleWave {
  id: number;
  x: number;
  y: number;
}

export default function InteractivePortrait({
  theme,
  className = '',
}: InteractivePortraitProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const innerMotionRef = useRef<HTMLDivElement | null>(null);
  const lightSpotRef = useRef<HTMLDivElement | null>(null);

  const [activeFrame, setActiveFrame] = useState<PortraitFrameKey>('rest');
  const [overrideExpression, setOverrideExpression] = useState<PortraitFrameKey | null>(null);
  const [isBlinking, setIsBlinking] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [ripples, setRipples] = useState<RippleWave[]>([]);

  const reducedMotionRef = useRef(false);
  // Spring state (position + velocity) for smooth critically-damped cursor glide
  const targetRef = useRef({ nx: 0, ny: 0 });
  const currentRef = useRef({ nx: 0, ny: 0, vx: 0, vy: 0 });
  const activeFrameRef = useRef<PortraitFrameKey>('rest');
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

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
          }, 135);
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

  // Critically-damped spring cursor tracker:
  // Drives continuous 60fps 3D tilt, inner-photo micro-parallax, cursor rim light,
  // and hysteresis-stabilized pose switching so movement feels silky between frames!
  const startAnimationLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    const tick = () => {
      const cur = currentRef.current;
      const tgt = targetRef.current;

      // Critically damped spring constants (smooth organic head inertia, zero overshoot)
      const stiffness = 0.085;
      const damping = 0.62;

      const ax = (tgt.nx - cur.nx) * stiffness;
      const ay = (tgt.ny - cur.ny) * stiffness;
      cur.vx = (cur.vx + ax) * damping;
      cur.vy = (cur.vy + ay) * damping;
      cur.nx += cur.vx;
      cur.ny += cur.vy;

      const settled =
        Math.abs(tgt.nx - cur.nx) < 0.0025 &&
        Math.abs(tgt.ny - cur.ny) < 0.0025 &&
        Math.abs(cur.vx) < 0.001 &&
        Math.abs(cur.vy) < 0.001;

      if (settled) {
        cur.nx = tgt.nx;
        cur.ny = tgt.ny;
        cur.vx = 0;
        cur.vy = 0;
      }

      if (!reducedMotionRef.current) {
        if (tiltRef.current) {
          const rotY = cur.nx * 6.5;
          const rotX = -cur.ny * 5.5;
          const tx = cur.nx * 4;
          const ty = cur.ny * 3;
          tiltRef.current.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
        }

        // Subtle continuous inner-frame head follow bridges every degree between discrete poses
        if (innerMotionRef.current) {
          const ix = cur.nx * 7.5;
          const iy = cur.ny * 5.5;
          innerMotionRef.current.style.transform = `translate3d(${ix.toFixed(2)}px, ${iy.toFixed(2)}px, 0) scale(1.045)`;
        }
      }

      if (lightSpotRef.current) {
        const lx = 50 + cur.nx * 36;
        const ly = 44 + cur.ny * 34;
        lightSpotRef.current.style.background = `radial-gradient(circle at ${lx.toFixed(1)}% ${ly.toFixed(1)}%, rgba(99, 102, 241, 0.22) 0%, rgba(56, 189, 248, 0.1) 38%, transparent 70%)`;
      }

      if (!overrideRef.current) {
        let next: PortraitFrameKey;
        if (isHoveredRef.current && Math.hypot(cur.nx, cur.ny) < 0.38) {
          next = 'smile';
        } else {
          next = resolveGazeFrameSmooth(cur.nx, cur.ny, activeFrameRef.current);
        }
        if (next !== activeFrameRef.current) {
          activeFrameRef.current = next;
          setActiveFrame(next);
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

  // Desktop cursor tracking across viewport while Hero is visible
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
      const radiusX = Math.max(rect.width * 1.45, 290);
      const radiusY = Math.max(rect.height * 1.35, 270);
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

  // Clean non-verbal reaction: single click/tap = warm smile, rapid poke = brief wince + subtle ripple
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

  // Mobile & tablet touch drag tracking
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
      {/* Subtle Ambient Backlight */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-6 sm:-inset-10 rounded-full blur-3xl transition-opacity duration-500 ${
          isLight
            ? 'bg-[radial-gradient(circle_at_35%_30%,rgba(59,130,246,0.18),rgba(99,102,241,0.12)_52%,transparent_75%)] opacity-85'
            : 'bg-[radial-gradient(circle_at_35%_30%,rgba(59,130,246,0.28),rgba(99,102,241,0.22)_52%,transparent_74%)] opacity-90'
        }`}
      />

      {/* Crisp Original Studio Portrait Card with GPU Multi-Layer Cross-Dissolve */}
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
        className={`group relative w-[264px] min-[390px]:w-[290px] sm:w-[340px] md:w-[360px] lg:w-[390px] xl:w-[416px] aspect-square rounded-[28px] sm:rounded-[34px] overflow-hidden cursor-pointer bg-[#10131C] transition-shadow duration-300 will-change-transform ${
          isLight
            ? 'ring-[6px] ring-white/95 border border-slate-300/80 shadow-[0_26px_65px_-18px_rgba(15,23,42,0.24)] hover:border-indigo-400'
            : 'border border-white/15 shadow-[0_28px_80px_-18px_rgba(0,0,0,0.88),0_0_48px_-16px_rgba(99,102,241,0.3)] hover:border-indigo-400/60'
        } ${overrideExpression === 'ouch' ? 'portrait-poke-shake' : ''}`}
      >
        {/* Continuous Micro-Parallax Layer containing all 12 GPU-ready pre-mounted frames */}
        <div
          ref={innerMotionRef}
          style={{ transform: 'translate3d(0px, 0px, 0) scale(1.045)' }}
          className="relative h-full w-full will-change-transform"
        >
          {FRAME_KEYS.map((key) => {
            const isActive = key === displayedKey;
            return (
              <img
                key={key}
                src={PORTRAIT_FRAMES[key]}
                alt={key === 'rest' ? 'Interactive portrait of Ar-jay Tabangin' : ''}
                aria-hidden={key !== 'rest'}
                width={640}
                height={640}
                loading="eager"
                decoding="async"
                draggable={false}
                className={`absolute inset-0 h-full w-full object-cover object-top pointer-events-none transition-opacity duration-[80ms] ease-out ${
                  isActive ? 'opacity-100 z-10' : 'opacity-0 z-0'
                }`}
              />
            );
          })}
        </div>

        {/* Dynamic Cursor-Following Subtle Studio Rim Light */}
        <div
          ref={lightSpotRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 mix-blend-screen transition-opacity duration-300"
        />

        {/* Restrained Subtle Glass Ripple on Click / Poke (no noisy emoji banner) */}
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
