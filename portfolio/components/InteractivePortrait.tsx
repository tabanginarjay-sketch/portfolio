'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

export type PortraitFrameKey =
  | 'rest'
  // Inner half-turn gaze ring (8 subtle directions for silky 2-ring cursor tracking)
  | 'mid_left'
  | 'mid_right'
  | 'mid_up'
  | 'mid_down'
  | 'mid_upleft'
  | 'mid_upright'
  | 'mid_downleft'
  | 'mid_downright'
  // Outer full-turn gaze ring (8 full directions)
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'upleft'
  | 'upright'
  | 'downleft'
  | 'downright'
  // Expressive live states
  | 'closed'
  | 'smile'
  | 'ouch'
  | 'shocked';

// 21 genuine pixel-aligned studio portrait frames (0ms instant crisp switch, zero AI ghosting)
const PORTRAIT_FRAMES: Record<PortraitFrameKey, string> = {
  rest: '/images/portrait/rest.webp',
  mid_left: '/images/portrait/mid_left.webp',
  mid_right: '/images/portrait/mid_right.webp',
  mid_up: '/images/portrait/mid_up.webp',
  mid_down: '/images/portrait/mid_down.webp',
  mid_upleft: '/images/portrait/mid_upleft.webp',
  mid_upright: '/images/portrait/mid_upright.webp',
  mid_downleft: '/images/portrait/mid_downleft.webp',
  mid_downright: '/images/portrait/mid_downright.webp',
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
  shocked: '/images/portrait/shocked.webp',
};

interface InteractivePortraitProps {
  theme: 'dark' | 'light';
  themeTransitionDirection?: 'to-light' | 'to-dark' | null;
  className?: string;
}

interface RippleWave {
  id: number;
  x: number;
  y: number;
}

/**
 * 17-position two-ring gaze resolver:
 * Ring 0 (center): rest
 * Ring 1 (0.14..0.50): 8 subtle half-gaze mid_* poses
 * Ring 2 (>= 0.50): 8 full-gaze outer poses
 */
function resolveTwoRingGaze(nx: number, ny: number): PortraitFrameKey {
  const dist = Math.hypot(nx, ny);
  if (dist < 0.13) return 'rest';

  const isInnerRing = dist < 0.44;
  const angle = Math.atan2(ny, nx) * (180 / Math.PI);

  if (angle >= -22.5 && angle < 22.5) return isInnerRing ? 'mid_right' : 'right';
  if (angle >= 22.5 && angle < 67.5) return isInnerRing ? 'mid_downright' : 'downright';
  if (angle >= 67.5 && angle < 112.5) return isInnerRing ? 'mid_down' : 'down';
  if (angle >= 112.5 && angle < 157.5) return isInnerRing ? 'mid_downleft' : 'downleft';
  if (angle >= 157.5 || angle < -157.5) return isInnerRing ? 'mid_left' : 'left';
  if (angle >= -157.5 && angle < -112.5) return isInnerRing ? 'mid_upleft' : 'upleft';
  if (angle >= -112.5 && angle < -67.5) return isInnerRing ? 'mid_up' : 'up';
  return isInnerRing ? 'mid_upright' : 'upright';
}

export default function InteractivePortrait({
  theme,
  themeTransitionDirection = null,
  className = '',
}: InteractivePortraitProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const lightSpotRef = useRef<HTMLDivElement | null>(null);

  const [activeFrame, setActiveFrame] = useState<PortraitFrameKey>('rest');
  const [overrideExpression, setOverrideExpression] = useState<PortraitFrameKey | null>(null);
  const [isBlinking, setIsBlinking] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [isSnappingBack, setIsSnappingBack] = useState(false);
  const [animFx, setAnimFx] = useState<'none' | 'ouch' | 'lightning' | 'fear'>('none');
  const [ripples, setRipples] = useState<RippleWave[]>([]);

  const reducedMotionRef = useRef(false);
  const targetRef = useRef({ nx: 0, ny: 0 });
  const currentRef = useRef({ nx: 0, ny: 0 });
  const rafRef = useRef<number | null>(null);
  const pokeTimesRef = useRef<number[]>([]);
  const timersRef = useRef<number[]>([]);
  const isHoveredRef = useRef(false);
  const isPullingRef = useRef(false);
  const overrideRef = useRef<PortraitFrameKey | null>(null);

  // Drag / Pull ("nahihila -> nasaktan") pointer state
  const dragRef = useRef({
    pointerId: -1,
    active: false,
    engaged: false,
    startX: 0,
    startY: 0,
    maxDist: 0,
    lastX: 50,
    lastY: 50,
  });

  useEffect(() => {
    isHoveredRef.current = isHovered;
  }, [isHovered]);

  useEffect(() => {
    isPullingRef.current = isPulling;
  }, [isPulling]);

  useEffect(() => {
    overrideRef.current = overrideExpression;
  }, [overrideExpression]);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  // Preload all 21 lightweight WebP frames once on mount so instant frame swaps have 0ms lag
  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    (Object.keys(PORTRAIT_FRAMES) as PortraitFrameKey[]).forEach((key) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = PORTRAIT_FRAMES[key];
    });

    return () => {
      clearScheduledTimers();
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [clearScheduledTimers]);

  // Natural quiet idle blinking every 3.4s - 6.2s
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let timeoutId: number;
    let closeId: number;

    const scheduleBlink = () => {
      const waitMs = 3400 + Math.random() * 2800;
      timeoutId = window.setTimeout(() => {
        if (!overrideRef.current && !isPullingRef.current && !document.hidden) {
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

  // Theme-Synced Emotional Reactions:
  // - Light Mode ("kikidlat" -> 'to-light'): Startled / Nagugulat (`shocked`) + lightning flash illumination!
  // - Dark Mode ("dark smoke" -> 'to-dark'): Spooked / Natatakot (alarmed glance around into shadows + fear shiver)!
  useEffect(() => {
    if (!themeTransitionDirection) return;

    clearScheduledTimers();
    setIsPulling(false);

    if (themeTransitionDirection === 'to-light') {
      // Lightning & thunder strike -> instant startled shock!
      schedule(() => {
        setOverrideExpression('shocked');
        setAnimFx('lightning');
      }, 45);

      // Brief startled recovery blink once lightning bloom fades
      schedule(() => {
        setOverrideExpression('closed');
      }, 1260);

      schedule(() => {
        setOverrideExpression(null);
        setAnimFx('none');
      }, 1410);
    } else if (themeTransitionDirection === 'to-dark') {
      // Creeping midnight smoke -> nervous spooked/scared sequence!
      schedule(() => {
        setOverrideExpression('shocked');
        setAnimFx('fear');
      }, 60);

      // Glances anxiously left then right into the rolling darkness
      schedule(() => {
        setOverrideExpression('upleft');
      }, 360);

      schedule(() => {
        setOverrideExpression('upright');
      }, 680);

      schedule(() => {
        setOverrideExpression('shocked');
      }, 980);

      // Recovery blink as Dark Mode finishes settling
      schedule(() => {
        setOverrideExpression('closed');
      }, 1340);

      schedule(() => {
        setOverrideExpression(null);
        setAnimFx('none');
      }, 1480);
    }
  }, [themeTransitionDirection, clearScheduledTimers, schedule]);

  // Crisp 60fps interpolated 3D tilt + 17-position two-ring instant 0ms gaze swap
  const startAnimationLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    const tick = () => {
      if (isPullingRef.current) {
        rafRef.current = null;
        return;
      }

      const cur = currentRef.current;
      const tgt = targetRef.current;
      const ease = 0.16;

      cur.nx += (tgt.nx - cur.nx) * ease;
      cur.ny += (tgt.ny - cur.ny) * ease;

      const settled = Math.abs(tgt.nx - cur.nx) < 0.003 && Math.abs(tgt.ny - cur.ny) < 0.003;
      if (settled) {
        cur.nx = tgt.nx;
        cur.ny = tgt.ny;
      }

      if (tiltRef.current && !reducedMotionRef.current) {
        const rotY = cur.nx * 7.2;
        const rotX = -cur.ny * 6.2;
        const tx = cur.nx * 4.5;
        const ty = cur.ny * 3.5;
        tiltRef.current.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      }

      if (lightSpotRef.current) {
        const lx = 50 + cur.nx * 36;
        const ly = 45 + cur.ny * 36;
        lightSpotRef.current.style.background = `radial-gradient(circle at ${lx.toFixed(1)}% ${ly.toFixed(1)}%, rgba(99, 102, 241, 0.24) 0%, rgba(56, 189, 248, 0.11) 36%, transparent 70%)`;
      }

      if (!overrideRef.current) {
        if (isHoveredRef.current && Math.hypot(cur.nx, cur.ny) < 0.13) {
          setActiveFrame((prev) => (prev === 'smile' ? prev : 'smile'));
        } else {
          const next = resolveTwoRingGaze(cur.nx, cur.ny);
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

  // Track desktop cursor across hero / viewport
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFinePointer) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (isPullingRef.current) return;
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;

      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.44;
      const radiusX = Math.max(rect.width * 1.15, 240);
      const radiusY = Math.max(rect.height * 1.1, 220);
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / radiusX));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / radiusY));

      targetRef.current = { nx, ny };
      startAnimationLoop();
    };

    const handleMouseLeaveWindow = () => {
      if (isPullingRef.current) return;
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

  const spawnRipple = useCallback((x: number, y: number) => {
    const waveId = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-2), { id: waveId, x, y }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== waveId));
    }, 680);
  }, []);

  const triggerReaction = useCallback(
    (
      expr: PortraitFrameKey,
      durationMs = 950,
      fx: 'none' | 'ouch' = 'none',
      rippleCoords?: { x: number; y: number }
    ) => {
      clearScheduledTimers();
      setOverrideExpression(expr);
      setAnimFx(fx);
      if (rippleCoords) spawnRipple(rippleCoords.x, rippleCoords.y);

      if (expr === 'ouch') {
        // Quick recovery blink right after hurt wince
        schedule(() => setOverrideExpression('closed'), durationMs);
        schedule(() => {
          setOverrideExpression(null);
          setAnimFx('none');
        }, durationMs + 135);
      } else {
        schedule(() => {
          setOverrideExpression(null);
          setAnimFx('none');
        }, durationMs);
      }
    },
    [clearScheduledTimers, schedule, spawnRipple]
  );

  // ============================================================================
  // ELASTIC DRAG / PULL ("NAHIHILA") -> SNAP-BACK -> HURT ("NASAKTAN")!
  // ============================================================================
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();

    dragRef.current = {
      pointerId: e.pointerId,
      active: true,
      engaged: false,
      startX: e.clientX,
      startY: e.clientY,
      maxDist: 0,
      lastX: ((e.clientX - rect.left) / rect.width) * 100,
      lastY: ((e.clientY - rect.top) / rect.height) * 100,
    };

    if (e.pointerType === 'mouse') {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
    }
  };

  const handlePointerMoveCard = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;

    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    const dist = Math.hypot(dx, dy);

    // On touch screens, allow vertical page scroll unless user pulls noticeably horizontally
    if (!d.engaged) {
      if (e.pointerType === 'touch') {
        if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.15) {
          d.active = false;
          return;
        }
        if (dist < 12) return;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
      } else if (dist < 8) {
        return;
      }

      d.engaged = true;
      setIsSnappingBack(false);
      setIsPulling(true);
      clearScheduledTimers();
    }

    if (dist > d.maxDist) d.maxDist = dist;

    // Elastic rubber-band physics (feels physically tugged / stretched like Video 2!)
    const pullX = Math.tanh(dx / 120) * 44;
    const pullY = Math.tanh(dy / 120) * 32;
    const stretchX = 1 + Math.min(0.11, Math.abs(pullX) / 420) - Math.min(0.05, Math.abs(pullY) / 560);
    const stretchY = 1 + Math.min(0.09, Math.abs(pullY) / 420) - Math.min(0.045, Math.abs(pullX) / 560);
    const skewX = (pullX / 44) * -5.5;
    const rotZ = (pullX / 44) * 5.2;

    if (tiltRef.current && !reducedMotionRef.current) {
      tiltRef.current.style.transform = `translate3d(${pullX.toFixed(1)}px, ${pullY.toFixed(1)}px, 0) rotate(${rotZ.toFixed(2)}deg) skewX(${skewX.toFixed(2)}deg) scale(${stretchX.toFixed(3)}, ${stretchY.toFixed(3)})`;
    }

    // Pulling hard (> 46px) makes him wince right away; moderate pull makes him resist looking back!
    if (dist > 46) {
      setOverrideExpression((prev) => (prev === 'ouch' ? prev : 'ouch'));
    } else {
      const resistFrame = resolveTwoRingGaze(-dx / 75, -dy / 75);
      setOverrideExpression((prev) => (prev === resistFrame ? prev : resistFrame));
    }
  };

  const finishPointerInteraction = (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    d.active = false;

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
    }

    if (d.engaged) {
      // Elastic rubber-band snap-back -> HURT ("nasaktan" / ouch!) reaction!
      setIsPulling(false);
      setIsSnappingBack(true);

      if (tiltRef.current) {
        tiltRef.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translate3d(0px, 0px, 0)';
      }

      if (!cancelled && d.maxDist > 16) {
        triggerReaction('ouch', 920, 'ouch', { x: 50, y: 48 });
      } else {
        setOverrideExpression(null);
      }

      window.setTimeout(() => {
        setIsSnappingBack(false);
        targetRef.current = { nx: 0, ny: 0 };
        currentRef.current = { nx: 0, ny: 0 };
      }, 520);
      return;
    }

    if (cancelled) return;

    // Simple click / tap (no drag): single click = warm smile, rapid double poke = ouch!
    const now = Date.now();
    pokeTimesRef.current = [...pokeTimesRef.current.filter((t) => now - t < 1600), now];

    if (pokeTimesRef.current.length >= 2) {
      triggerReaction('ouch', 920, 'ouch', { x: d.lastX, y: d.lastY });
    } else {
      triggerReaction('smile', 1050, 'none', { x: d.lastX, y: d.lastY });
    }
  };

  const displayedKey: PortraitFrameKey =
    overrideExpression ?? (isBlinking ? 'closed' : activeFrame);

  const isLight = theme === 'light';

  const fxClass =
    animFx === 'lightning'
      ? 'portrait-startle-jolt'
      : animFx === 'fear'
        ? 'portrait-fear-shiver'
        : animFx === 'ouch'
          ? 'portrait-poke-shake'
          : '';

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

      {/* Crisp 21-Pose Studio Portrait Card — 0ms Instant Swap + Elastic Drag-Pull + Theme Reactions */}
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
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMoveCard}
        onPointerUp={(e) => finishPointerInteraction(e, false)}
        onPointerCancel={(e) => finishPointerInteraction(e, true)}
        role="button"
        tabIndex={0}
        aria-label="Interactive portrait of Ar-jay Tabangin. Move cursor to track eyes, click or drag-pull to react."
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerReaction('smile', 1050, 'none', { x: 50, y: 50 });
          }
        }}
        style={{
          touchAction: 'pan-y',
          transition: isSnappingBack
            ? 'transform 520ms cubic-bezier(0.22, 1.56, 0.36, 1), box-shadow 300ms ease, border-color 300ms ease'
            : 'box-shadow 300ms ease, border-color 300ms ease',
        }}
        className={`group relative w-[264px] min-[390px]:w-[290px] sm:w-[340px] md:w-[360px] lg:w-[390px] xl:w-[416px] aspect-square rounded-[28px] sm:rounded-[34px] overflow-hidden bg-[#10131C] will-change-transform ${
          isPulling ? 'cursor-grabbing' : 'cursor-grab'
        } ${
          isLight
            ? 'ring-[6px] ring-white/95 border border-slate-300/80 shadow-[0_26px_65px_-18px_rgba(15,23,42,0.24)] hover:border-indigo-400'
            : 'border border-white/15 shadow-[0_28px_80px_-18px_rgba(0,0,0,0.88),0_0_48px_-16px_rgba(99,102,241,0.3)] hover:border-indigo-400/60'
        } ${fxClass}`}
      >
        {/* Base neutral frame underneath + Instant 0ms active frame on top (zero flicker, zero crossfade ghosting) */}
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
            displayedKey === 'ouch'
              ? 'scale-[1.03]'
              : displayedKey === 'shocked'
                ? 'scale-[1.022]'
                : displayedKey === 'smile'
                  ? 'scale-[1.014]'
                  : 'scale-100'
          }`}
        />

        {/* Dynamic Cursor-Following Subtle Studio Rim Light */}
        <div
          ref={lightSpotRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 mix-blend-screen transition-opacity duration-300"
        />

        {/* Lightning Flash Illumination Overlay when switching to Light Mode ("kikidlat") */}
        {animFx === 'lightning' && (
          <div
            aria-hidden="true"
            className="portrait-lightning-flash pointer-events-none absolute inset-0 z-[25]"
          />
        )}

        {/* Creeping Shadow Vignette Overlay when switching to Dark Mode ("natatakot") */}
        {animFx === 'fear' && (
          <div
            aria-hidden="true"
            className="portrait-fear-vignette pointer-events-none absolute inset-0 z-[25]"
          />
        )}

        {/* Restrained Subtle Glass Ripple on Click / Snap-back */}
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
