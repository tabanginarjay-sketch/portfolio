'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  preloadPortraitSounds,
  playPortraitPokeSmileSound,
  playPortraitStretchTick,
  playPortraitStretchVoice,
  playPortraitSnapHurtSound,
  playPortraitStartleSound,
  playPortraitFearSound,
} from '../lib/portraitSoundFx';

export type PortraitFrameKey =
  | 'rest'
  // Inner half-turn gaze ring (8 subtle directions for silky 2-ring cursor/touch tracking)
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
  soundEnabled?: boolean;
  themeTransitionDirection?: 'to-light' | 'to-dark' | null;
  className?: string;
}

interface RippleWave {
  id: number;
  x: number;
  y: number;
  kind: 'soft' | 'impact';
}

interface ImpactBurst {
  id: number;
  x: number;
  y: number;
}

interface RubberSpringState {
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  sx: number;
  sy: number;
  vsx: number;
  vsy: number;
  skewX: number;
  skewY: number;
  vskx: number;
  vsky: number;
  rot: number;
  vrot: number;
  originX: number;
  originY: number;
}

/**
 * 17-position two-ring gaze resolver:
 * Ring 0 (center): rest
 * Ring 1 (0.13..0.44): 8 subtle half-gaze mid_* poses
 * Ring 2 (>= 0.44): 8 full-gaze outer poses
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
  soundEnabled = true,
  themeTransitionDirection = null,
  className = '',
}: InteractivePortraitProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const lightSpotRef = useRef<HTMLDivElement | null>(null);
  const tensionGlowRef = useRef<HTMLDivElement | null>(null);

  const [activeFrame, setActiveFrame] = useState<PortraitFrameKey>('rest');
  const [overrideExpression, setOverrideExpression] = useState<PortraitFrameKey | null>(null);
  const [isBlinking, setIsBlinking] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [animFx, setAnimFx] = useState<'none' | 'ouch' | 'lightning' | 'fear'>('none');
  const [ripples, setRipples] = useState<RippleWave[]>([]);
  const [bursts, setBursts] = useState<ImpactBurst[]>([]);

  const reducedMotionRef = useRef(false);
  const soundEnabledRef = useRef(soundEnabled);
  const targetRef = useRef({ nx: 0, ny: 0 });
  const currentRef = useRef({ nx: 0, ny: 0 });
  const rafRef = useRef<number | null>(null);
  const springRafRef = useRef<number | null>(null);
  const isSpringingRef = useRef(false);
  const touchRelaxTimerRef = useRef<number | null>(null);
  const pokeTimesRef = useRef<number[]>([]);
  const timersRef = useRef<number[]>([]);
  const isHoveredRef = useRef(false);
  const isPullingRef = useRef(false);
  const overrideRef = useRef<PortraitFrameKey | null>(null);

  // Soft rubber physics state for stretch + multi-oscillation jelly bounce-back (pure GPU transform!)
  const springRef = useRef<RubberSpringState>({
    tx: 0,
    ty: 0,
    vx: 0,
    vy: 0,
    sx: 1,
    sy: 1,
    vsx: 0,
    vsy: 0,
    skewX: 0,
    skewY: 0,
    vskx: 0,
    vsky: 0,
    rot: 0,
    vrot: 0,
    originX: 50,
    originY: 50,
  });

  // Drag / Pull ("nahihila parang rubber -> soft bounce") pointer state
  const dragRef = useRef({
    pointerId: -1,
    active: false,
    engaged: false,
    spokeStretch: false,
    startX: 0,
    startY: 0,
    maxDist: 0,
    lastDistForSfx: 0,
    lastX: 50,
    lastY: 50,
  });

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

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

  const stopRubberSpring = useCallback(() => {
    if (springRafRef.current !== null) {
      window.cancelAnimationFrame(springRafRef.current);
      springRafRef.current = null;
    }
    isSpringingRef.current = false;
  }, []);

  const applyRubberTransform = useCallback((s: RubberSpringState) => {
    const el = tiltRef.current;
    if (!el || reducedMotionRef.current) return;
    el.style.transformOrigin = `${s.originX.toFixed(1)}% ${s.originY.toFixed(1)}%`;
    el.style.transform = `translate3d(${s.tx.toFixed(2)}px, ${s.ty.toFixed(2)}px, 0) rotate(${s.rot.toFixed(2)}deg) skew(${s.skewX.toFixed(2)}deg, ${s.skewY.toFixed(2)}deg) scale(${s.sx.toFixed(4)}, ${s.sy.toFixed(4)})`;
  }, []);

  // 60fps Hooke's Law soft elastic rubber bounce-back (100% GPU compositor transform!)
  const launchRubberSpring = useCallback(
    (onSettled?: () => void) => {
      if (reducedMotionRef.current) {
        if (tiltRef.current) {
          tiltRef.current.style.transform = '';
          tiltRef.current.style.transformOrigin = '50% 50%';
        }
        onSettled?.();
        return;
      }

      stopRubberSpring();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      isSpringingRef.current = true;
      let lastTime = performance.now();

      // Soft silicone-rubber spring constants (zeta ~ 0.29 on scale = silky multi-bounce wobble!)
      const kPos = 215;
      const cPos = 11.4;
      const kScale = 235;
      const cScale = 9.0;
      const kAngle = 195;
      const cAngle = 10.2;

      const step = (now: number) => {
        if (!isSpringingRef.current) return;
        const dt = Math.min(0.032, Math.max(0.004, (now - lastTime) / 1000));
        lastTime = now;

        const s = springRef.current;

        s.vx += (-kPos * s.tx - cPos * s.vx) * dt;
        s.vy += (-kPos * s.ty - cPos * s.vy) * dt;
        s.tx += s.vx * dt;
        s.ty += s.vy * dt;

        const dsx = s.sx - 1;
        const dsy = s.sy - 1;
        s.vsx += (-kScale * dsx - cScale * s.vsx) * dt;
        s.vsy += (-kScale * dsy - cScale * s.vsy) * dt;
        s.sx += s.vsx * dt;
        s.sy += s.vsy * dt;

        s.vskx += (-kAngle * s.skewX - cAngle * s.vskx) * dt;
        s.vsky += (-kAngle * s.skewY - cAngle * s.vsky) * dt;
        s.vrot += (-kAngle * s.rot - cAngle * s.vrot) * dt;
        s.skewX += s.vskx * dt;
        s.skewY += s.vsky * dt;
        s.rot += s.vrot * dt;

        s.originX += (50 - s.originX) * Math.min(1, dt * 8.5);
        s.originY += (50 - s.originY) * Math.min(1, dt * 8.5);

        applyRubberTransform(s);

        const energy =
          Math.abs(s.tx) +
          Math.abs(s.ty) +
          Math.abs(s.vx) * 0.08 +
          Math.abs(s.vy) * 0.08 +
          Math.abs(s.sx - 1) * 140 +
          Math.abs(s.sy - 1) * 140 +
          Math.abs(s.vsx) * 14 +
          Math.abs(s.vsy) * 14 +
          Math.abs(s.skewX) +
          Math.abs(s.skewY) +
          Math.abs(s.rot);

        if (energy < 0.35) {
          s.tx = 0;
          s.ty = 0;
          s.vx = 0;
          s.vy = 0;
          s.sx = 1;
          s.sy = 1;
          s.vsx = 0;
          s.vsy = 0;
          s.skewX = 0;
          s.skewY = 0;
          s.vskx = 0;
          s.vsky = 0;
          s.rot = 0;
          s.vrot = 0;
          s.originX = 50;
          s.originY = 50;
          isSpringingRef.current = false;
          springRafRef.current = null;
          if (tiltRef.current) {
            tiltRef.current.style.transformOrigin = '50% 50%';
            tiltRef.current.style.transform =
              'perspective(1000px) rotateX(0deg) rotateY(0deg) translate3d(0px, 0px, 0)';
          }
          onSettled?.();
          return;
        }

        springRafRef.current = window.requestAnimationFrame(step);
      };

      springRafRef.current = window.requestAnimationFrame(step);
    },
    [applyRubberTransform, stopRubberSpring]
  );

  // Preload all 21 lightweight WebP frames immediately; defer vocal MP3 preload until after first paint
  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    (Object.keys(PORTRAIT_FRAMES) as PortraitFrameKey[]).forEach((key) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = PORTRAIT_FRAMES[key];
    });

    const soundPreloadTimer = window.setTimeout(() => {
      preloadPortraitSounds();
    }, 1200);

    return () => {
      window.clearTimeout(soundPreloadTimer);
      clearScheduledTimers();
      stopRubberSpring();
      if (touchRelaxTimerRef.current !== null) {
        window.clearTimeout(touchRelaxTimerRef.current);
      }
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [clearScheduledTimers, stopRubberSpring]);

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

  // Theme-Synced Emotional Reactions + Real Vocal SFX
  useEffect(() => {
    if (!themeTransitionDirection) return;

    clearScheduledTimers();
    stopRubberSpring();
    setIsPulling(false);
    if (tensionGlowRef.current) tensionGlowRef.current.style.opacity = '0';

    if (themeTransitionDirection === 'to-light') {
      schedule(() => {
        setOverrideExpression('shocked');
        setAnimFx('lightning');
        if (soundEnabledRef.current) playPortraitStartleSound();
      }, 45);

      schedule(() => {
        setOverrideExpression('closed');
      }, 1720);

      schedule(() => {
        setOverrideExpression(null);
        setAnimFx('none');
      }, 1860);
    } else if (themeTransitionDirection === 'to-dark') {
      schedule(() => {
        setOverrideExpression('shocked');
        setAnimFx('fear');
        if (soundEnabledRef.current) playPortraitFearSound();
      }, 60);

      schedule(() => {
        setOverrideExpression('upleft');
      }, 360);

      schedule(() => {
        setOverrideExpression('upright');
      }, 680);

      schedule(() => {
        setOverrideExpression('shocked');
      }, 980);

      schedule(() => {
        setOverrideExpression('closed');
      }, 1340);

      schedule(() => {
        setOverrideExpression(null);
        setAnimFx('none');
      }, 1480);
    }
  }, [themeTransitionDirection, clearScheduledTimers, schedule, stopRubberSpring]);

  // Crisp 60fps interpolated 3D tilt + 17-position two-ring instant 0ms gaze swap (auto-sleeps when settled!)
  const startAnimationLoop = useCallback(() => {
    if (rafRef.current !== null || isPullingRef.current || isSpringingRef.current) return;

    const tick = () => {
      if (isPullingRef.current || isSpringingRef.current) {
        rafRef.current = null;
        return;
      }

      const cur = currentRef.current;
      const tgt = targetRef.current;
      const ease = 0.2;

      cur.nx += (tgt.nx - cur.nx) * ease;
      cur.ny += (tgt.ny - cur.ny) * ease;

      const settled = Math.abs(tgt.nx - cur.nx) < 0.004 && Math.abs(tgt.ny - cur.ny) < 0.004;
      if (settled) {
        cur.nx = tgt.nx;
        cur.ny = tgt.ny;
      }

      if (tiltRef.current && !reducedMotionRef.current) {
        const rotY = cur.nx * 7.2;
        const rotX = -cur.ny * 6.2;
        const tx = cur.nx * 4.5;
        const ty = cur.ny * 3.5;
        tiltRef.current.style.transformOrigin = '50% 50%';
        tiltRef.current.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      }

      if (lightSpotRef.current) {
        const lx = 50 + cur.nx * 36;
        const ly = 45 + cur.ny * 36;
        lightSpotRef.current.style.background = `radial-gradient(circle at ${lx.toFixed(1)}% ${ly.toFixed(1)}%, rgba(99, 102, 241, 0.22) 0%, rgba(56, 189, 248, 0.1) 36%, transparent 70%)`;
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

  // UNIFIED DESKTOP CURSOR + MOBILE TAP/TOUCH GAZE TRACKING!
  // - Desktop: tracks mouse cursor smoothly across viewport
  // - Mobile / Tablet: tap or slide your finger ANYWHERE on screen and Ar-jay's eyes, head & tilt follow it!
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const updateGazeFromPoint = (clientX: number, clientY: number, isTouch: boolean) => {
      if (isPullingRef.current || isSpringingRef.current) return;
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;

      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.44;
      // On narrow mobile screens, use a tighter radius so tapping edges hits full outer gaze poses!
      const radiusX = isTouch ? Math.max(rect.width * 0.62, 115) : Math.max(rect.width * 1.15, 240);
      const radiusY = isTouch ? Math.max(rect.height * 0.78, 150) : Math.max(rect.height * 1.1, 220);

      const nx = Math.max(-1, Math.min(1, (clientX - cx) / radiusX));
      const ny = Math.max(-1, Math.min(1, (clientY - cy) / radiusY));

      targetRef.current = { nx, ny };
      startAnimationLoop();
    };

    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      updateGazeFromPoint(e.clientX, e.clientY, false);
    };

    const handleMouseLeaveWindow = () => {
      if (isPullingRef.current || isSpringingRef.current) return;
      targetRef.current = { nx: 0, ny: 0 };
      startAnimationLoop();
    };

    // Mobile & Tablet touch tracking: tap anywhere or glide finger -> eyes & face follow!
    const handleTouchPoint = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      if (touchRelaxTimerRef.current !== null) {
        window.clearTimeout(touchRelaxTimerRef.current);
        touchRelaxTimerRef.current = null;
      }

      // If touching directly inside the portrait card, let the portrait's tap/stretch handlers take priority
      const cardEl = tiltRef.current;
      if (cardEl && e.target instanceof Node && cardEl.contains(e.target)) {
        return;
      }

      updateGazeFromPoint(touch.clientX, touch.clientY, true);
    };

    const handleTouchEnd = () => {
      if (isPullingRef.current || isSpringingRef.current) return;
      if (touchRelaxTimerRef.current !== null) {
        window.clearTimeout(touchRelaxTimerRef.current);
      }
      // Hold gaze at the tapped spot for ~1.8s so mobile visitors clearly see him looking there, then relax gently
      touchRelaxTimerRef.current = window.setTimeout(() => {
        touchRelaxTimerRef.current = null;
        if (!isPullingRef.current && !isSpringingRef.current) {
          targetRef.current = { nx: 0, ny: 0 };
          startAnimationLoop();
        }
      }, 1800);
    };

    if (isFinePointer) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      document.addEventListener('mouseleave', handleMouseLeaveWindow);
    }

    window.addEventListener('touchstart', handleTouchPoint, { passive: true });
    window.addEventListener('touchmove', handleTouchPoint, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      if (isFinePointer) {
        window.removeEventListener('pointermove', handlePointerMove);
        document.removeEventListener('mouseleave', handleMouseLeaveWindow);
      }
      window.removeEventListener('touchstart', handleTouchPoint);
      window.removeEventListener('touchmove', handleTouchPoint);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [startAnimationLoop]);

  const spawnRipple = useCallback((x: number, y: number, kind: 'soft' | 'impact') => {
    const waveId = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-2), { id: waveId, x, y, kind }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== waveId));
    }, 680);
  }, []);

  const spawnImpactBurst = useCallback((x: number, y: number) => {
    const burstId = Date.now() + Math.random();
    setBursts((prev) => [...prev.slice(-2), { id: burstId, x, y }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== burstId));
    }, 580);
  }, []);

  const triggerReaction = useCallback(
    (
      expr: PortraitFrameKey,
      durationMs = 950,
      fx: 'none' | 'ouch' = 'none',
      rippleCoords?: { x: number; y: number },
      fromStretch = false,
      stretchIntensity = 1
    ) => {
      clearScheduledTimers();
      setOverrideExpression(expr);
      setAnimFx(fx);

      if (expr === 'ouch') {
        if (soundEnabledRef.current) playPortraitSnapHurtSound(fromStretch, stretchIntensity);
        if (rippleCoords) {
          spawnRipple(rippleCoords.x, rippleCoords.y, 'impact');
          spawnImpactBurst(rippleCoords.x, rippleCoords.y);
        }
        schedule(() => setOverrideExpression('closed'), durationMs);
        schedule(() => {
          setOverrideExpression(null);
          setAnimFx('none');
        }, durationMs + 135);
      } else {
        if (soundEnabledRef.current) playPortraitPokeSmileSound();
        if (rippleCoords) spawnRipple(rippleCoords.x, rippleCoords.y, 'soft');
        schedule(() => {
          setOverrideExpression(null);
          setAnimFx('none');
        }, durationMs);
      }
    },
    [clearScheduledTimers, schedule, spawnRipple, spawnImpactBurst]
  );

  // ============================================================================
  // TRUE RUBBER STRETCHABLE PHYSICS ("PARANG RUBBER") + SOFT JELLO BOUNCE-BACK!
  // Zero React re-renders while dragging -> silky 60fps on desktop & mobile!
  // ============================================================================
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();

    dragRef.current = {
      pointerId: e.pointerId,
      active: true,
      engaged: false,
      spokeStretch: false,
      startX: e.clientX,
      startY: e.clientY,
      maxDist: 0,
      lastDistForSfx: 0,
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

    // On touch screens, keep vertical page scrolling effortless unless user pulls horizontally
    if (!d.engaged) {
      if (e.pointerType === 'touch') {
        if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.15) {
          d.active = false;
          return;
        }
        if (dist < 10) return;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
      } else if (dist < 7) {
        return;
      }

      d.engaged = true;
      stopRubberSpring();
      setIsPulling(true);
      clearScheduledTimers();
    }

    if (dist > d.maxDist) d.maxDist = dist;

    // Direct ref opacity mutation (ZERO React re-render per drag pixel!)
    const tension = Math.min(1, dist / 165);
    if (tensionGlowRef.current) {
      tensionGlowRef.current.style.opacity = Math.min(0.9, 0.24 + tension * 0.66).toFixed(2);
    }

    // Real voice reaction once pulled into stretch ("Huy, wag mo 'ko hilahin!") + soft rubber creak
    if (soundEnabledRef.current) {
      if (dist > 28 && !d.spokeStretch) {
        d.spokeStretch = true;
        playPortraitStretchVoice();
      }
      if (Math.abs(dist - d.lastDistForSfx) > 20) {
        d.lastDistForSfx = dist;
        playPortraitStretchTick(tension);
      }
    }

    // Genuine soft silicone/rubber stretch math (anchored opposite side + volume-preserving squash & stretch!)
    const nx = Math.tanh(dx / 135);
    const ny = Math.tanh(dy / 135);
    const ax = Math.abs(nx);
    const ay = Math.abs(ny);

    const tx = nx * 46;
    const ty = ny * 34;
    const sx = Math.max(0.76, Math.min(1.34, 1 + ax * 0.34 - ay * 0.19));
    const sy = Math.max(0.76, Math.min(1.30, 1 + ay * 0.30 - ax * 0.22));
    const skewX = -nx * 10.5;
    const skewY = ny * 5.2;
    const rot = nx * 6.5 - ny * 2.0;

    const originX = 50 - nx * 36;
    const originY = 50 - ny * 36;

    const s = springRef.current;
    s.tx = tx;
    s.ty = ty;
    s.vx = 0;
    s.vy = 0;
    s.sx = sx;
    s.sy = sy;
    s.vsx = 0;
    s.vsy = 0;
    s.skewX = skewX;
    s.skewY = skewY;
    s.vskx = 0;
    s.vsky = 0;
    s.rot = rot;
    s.vrot = 0;
    s.originX = originX;
    s.originY = originY;

    applyRubberTransform(s);

    if (dist > 42) {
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
      setIsPulling(false);
      if (tensionGlowRef.current) tensionGlowRef.current.style.opacity = '0';

      const s = springRef.current;
      s.vsx = -(s.sx - 1) * 4.5;
      s.vsy = -(s.sy - 1) * 4.5;

      const intensity = Math.min(1.2, Math.max(0.55, d.maxDist / 120));

      launchRubberSpring(() => {
        targetRef.current = { nx: 0, ny: 0 };
        currentRef.current = { nx: 0, ny: 0 };
      });

      if (!cancelled && d.maxDist > 16) {
        triggerReaction('ouch', 980, 'ouch', { x: 50, y: 48 }, true, intensity);
      } else {
        setOverrideExpression(null);
      }
      return;
    }

    if (cancelled) return;

    // Simple click / tap directly on portrait:
    const now = Date.now();
    pokeTimesRef.current = [...pokeTimesRef.current.filter((t) => now - t < 1600), now];
    const s = springRef.current;
    s.originX = d.lastX;
    s.originY = d.lastY;

    if (pokeTimesRef.current.length >= 2) {
      s.sx = 0.88;
      s.sy = 1.13;
      s.vsx = 2.6;
      s.vsy = -2.4;
      s.rot = d.lastX < 50 ? 4.8 : -4.8;
      s.skewX = d.lastX < 50 ? -5.5 : 5.5;
      launchRubberSpring();
      triggerReaction('ouch', 980, 'ouch', { x: d.lastX, y: d.lastY }, false, 0.85);
    } else {
      s.sx = 1.075;
      s.sy = 0.925;
      s.vsx = -1.4;
      s.vsy = 1.4;
      s.rot = d.lastX < 50 ? -2.2 : 2.2;
      launchRubberSpring();
      triggerReaction('smile', 1050, 'none', { x: d.lastX, y: d.lastY }, false, 0.5);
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
        : '';

  return (
    <div
      ref={stageRef}
      className={`relative flex flex-col items-center select-none ${className}`}
    >
      {/* Pure Radial Ambient Studio Backlight (ZERO blur-3xl GPU raster filter!) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-8 sm:-inset-12 rounded-full ${
          isLight
            ? 'bg-[radial-gradient(circle_at_50%_48%,rgba(59,130,246,0.24)_0%,rgba(124,58,237,0.16)_44%,transparent_72%)]'
            : 'bg-[radial-gradient(circle_at_50%_48%,rgba(59,130,246,0.24)_0%,rgba(99,102,241,0.16)_42%,transparent_72%)]'
        }`}
      />

      {/* Crisp 21-Pose Studio Portrait Card with True Rubber Stretch & Soft Jello Bounce */}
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
        aria-label="Interactive rubber-elastic portrait of Ar-jay Tabangin. Move cursor or tap anywhere on mobile to track eyes, click or double-click to react, drag and pull to stretch like rubber."
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            springRef.current.sx = 1.075;
            springRef.current.sy = 0.925;
            launchRubberSpring();
            triggerReaction('smile', 1050, 'none', { x: 50, y: 50 }, false);
          }
        }}
        style={{
          touchAction: 'pan-y',
          transition: 'box-shadow 260ms ease, border-color 260ms ease',
        }}
        className={`group relative w-[248px] min-[390px]:w-[272px] sm:w-[308px] md:w-[324px] lg:w-[324px] xl:w-[356px] 2xl:w-[392px] aspect-square rounded-[26px] sm:rounded-[32px] overflow-hidden bg-[#10131C] will-change-transform ${
          isPulling ? 'cursor-grabbing' : 'cursor-grab'
        } ${
          animFx === 'ouch'
            ? 'border-2 border-rose-400/80 shadow-[0_0_45px_-8px_rgba(251,113,133,0.65)]'
            : animFx === 'lightning'
              ? 'border-2 border-sky-300 shadow-[0_0_55px_-6px_rgba(125,211,252,0.85)]'
              : isPulling
                ? 'border-2 border-indigo-400/85 shadow-[0_26px_76px_-14px_rgba(99,102,241,0.52)]'
                : isLight
                  ? 'ring-[6px] ring-white/95 border border-slate-300/85 shadow-[0_24px_60px_-18px_rgba(15,23,42,0.24)] hover:border-indigo-400'
                  : 'border border-white/15 shadow-[0_26px_76px_-18px_rgba(0,0,0,0.88),0_0_44px_-16px_rgba(99,102,241,0.3)] hover:border-indigo-400/60'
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

        {/* Dynamic Cursor/Touch-Following Subtle Studio Rim Light */}
        <div
          ref={lightSpotRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
        />

        {/* Elastic Stretch Tension Rim Glow driven by ref (ZERO React re-render while dragging!) */}
        <div
          ref={tensionGlowRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-[24] rounded-[inherit] shadow-[inset_0_0_46px_rgba(99,102,241,0.75)]"
        />

        {/* Lightning Flash Illumination + Crisp Vector Surprise Rays when switching to Light Mode ("nagugulat") */}
        {animFx === 'lightning' && (
          <>
            <div
              aria-hidden="true"
              className="portrait-lightning-flash pointer-events-none absolute inset-0 z-[25]"
            />
            <svg
              aria-hidden="true"
              viewBox="0 0 120 120"
              className="portrait-shock-rays pointer-events-none absolute top-3 right-3 z-[28] w-14 h-14 text-sky-200"
            >
              <line x1="28" y1="88" x2="54" y2="34" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              <line x1="56" y1="92" x2="94" y2="54" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
              <line x1="74" y1="104" x2="108" y2="88" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </>
        )}

        {/* Creeping Midnight Shadow Vignette when switching to Dark Mode ("natatakot") */}
        {animFx === 'fear' && (
          <div
            aria-hidden="true"
            className="portrait-fear-vignette pointer-events-none absolute inset-0 z-[25]"
          />
        )}

        {/* Kinetic Comic-Editorial Impact Burst Lines when hurt ("nasaktan" — snap-back or double-poke) */}
        {bursts.map((b) => (
          <svg
            key={b.id}
            aria-hidden="true"
            viewBox="0 0 120 120"
            style={{ left: `${b.x}%`, top: `${b.y}%` }}
            className="portrait-impact-burst pointer-events-none absolute z-[29] w-32 h-32 text-white"
          >
            <line x1="60" y1="6" x2="60" y2="28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            <line x1="60" y1="92" x2="60" y2="114" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            <line x1="6" y1="60" x2="28" y2="60" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            <line x1="92" y1="60" x2="114" y2="60" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            <line x1="20" y1="20" x2="36" y2="36" stroke="#FDA4AF" strokeWidth="4" strokeLinecap="round" />
            <line x1="100" y1="20" x2="84" y2="36" stroke="#FDA4AF" strokeWidth="4" strokeLinecap="round" />
            <line x1="20" y1="100" x2="36" y2="84" stroke="#FDA4AF" strokeWidth="4" strokeLinecap="round" />
            <line x1="100" y1="100" x2="84" y2="84" stroke="#FDA4AF" strokeWidth="4" strokeLinecap="round" />
          </svg>
        ))}

        {/* Restrained Subtle Glass Ripple on Click / Snap-back */}
        {ripples.map((r) => (
          <span
            key={r.id}
            aria-hidden="true"
            style={{ left: `${r.x}%`, top: `${r.y}%` }}
            className={`portrait-ripple-ring pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
              r.kind === 'impact' ? 'border-rose-300/75' : 'border-sky-300/55'
            }`}
          />
        ))}
      </div>

      {/* Minimal, Crisp Interactive Guide right underneath the Portrait (NO backdrop-blur over live canvas!) */}
      <div
        className={`mt-2.5 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[10.5px] sm:text-[11px] font-mono tracking-wide transition-colors ${
          isLight
            ? 'bg-white/95 border-indigo-200/90 text-slate-800 shadow-[0_8px_20px_-8px_rgba(30,41,89,0.22)]'
            : 'bg-[#0B0E1A]/92 border-white/14 text-zinc-200'
        }`}
      >
        <span className="hidden sm:inline">
          Click · Double-click · Drag &amp; stretch
        </span>
        <span className="sm:hidden">
          Tap anywhere to track · Tap or drag photo
        </span>
      </div>
    </div>
  );
}
