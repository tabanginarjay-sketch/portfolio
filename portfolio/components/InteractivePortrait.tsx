'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FaceRubberWarpRenderer } from '../lib/faceRubberWarp';
import {
  preloadPortraitSounds,
  playPortraitPokeSmileSound,
  playPortraitStretchTick,
  playPortraitStretchVoice,
  playPortraitSnapHurtSound,
  playPortraitStartleSound,
  playPortraitFearSound,
} from '../lib/portraitSoundFx';

const COMPASS_16 = [
  'right', 'ese', 'downright', 'sse',
  'down', 'ssw', 'downleft', 'wsw',
  'left', 'wnw', 'upleft', 'nnw',
  'up', 'nne', 'upright', 'ene',
] as const;

const DIRS_8 = [
  'right', 'downright', 'down', 'downleft',
  'left', 'upleft', 'up', 'upright',
] as const;

type Compass16 = (typeof COMPASS_16)[number];
type Dir8 = (typeof DIRS_8)[number];
type RadialPrefix = 'r1' | 'r2' | 'r3' | 'r4' | 'r5';
type RadialFrameKey = `${RadialPrefix}_${Compass16}`;
type DirectionalAliveKey =
  | `closed_${Dir8}`
  | `closed_r3_${Dir8}`
  | `smile_${Dir8}`
  | `smile_r3_${Dir8}`
  | `closed_smile_${Dir8}`
  | `closed_smile_r3_${Dir8}`;

type ReactionFrameKey =
  | 'half_blink'
  | 'closed'
  | 'closed_smile'
  | 'smile_1'
  | 'soft_smile'
  | 'smile_3'
  | 'smile'
  | 'half_wink'
  | 'wink'
  | 'ouch_1'
  | 'mid_ouch'
  | 'ouch_3'
  | 'ouch'
  | 'ouch_squint'
  | 'ouch_left'
  | 'ouch_right'
  | 'shock_1'
  | 'mid_shocked'
  | 'shock_3'
  | 'shocked'
  | 'shock_upleft'
  | 'shock_upright'
  | 'shock_left'
  | 'shock_right';

export type PortraitFrameKey = 'rest' | Compass16 | RadialFrameKey | DirectionalAliveKey | ReactionFrameKey;

const REACTION_KEYS: ReactionFrameKey[] = [
  'half_blink', 'closed', 'closed_smile',
  'smile_1', 'soft_smile', 'smile_3', 'smile', 'half_wink', 'wink',
  'ouch_1', 'mid_ouch', 'ouch_3', 'ouch', 'ouch_squint', 'ouch_left', 'ouch_right',
  'shock_1', 'mid_shocked', 'shock_3', 'shocked', 'shock_upleft', 'shock_upright', 'shock_left', 'shock_right',
];

const CLOSED_OUTER_8 = DIRS_8.map((d) => `closed_${d}` as PortraitFrameKey);
const CLOSED_MID_8 = DIRS_8.map((d) => `closed_r3_${d}` as PortraitFrameKey);
const SMILE_OUTER_8 = DIRS_8.map((d) => `smile_${d}` as PortraitFrameKey);
const SMILE_MID_8 = DIRS_8.map((d) => `smile_r3_${d}` as PortraitFrameKey);
const CLOSED_SMILE_OUTER_8 = DIRS_8.map((d) => `closed_smile_${d}` as PortraitFrameKey);
const CLOSED_SMILE_MID_8 = DIRS_8.map((d) => `closed_smile_r3_${d}` as PortraitFrameKey);

const RING_1_KEYS = COMPASS_16.map((c) => `r1_${c}` as PortraitFrameKey);
const RING_2_KEYS = COMPASS_16.map((c) => `r2_${c}` as PortraitFrameKey);
const RING_3_KEYS = COMPASS_16.map((c) => `r3_${c}` as PortraitFrameKey);
const RING_4_KEYS = COMPASS_16.map((c) => `r4_${c}` as PortraitFrameKey);
const RING_5_KEYS = COMPASS_16.map((c) => `r5_${c}` as PortraitFrameKey);
const RING_6_KEYS = COMPASS_16.map((c) => c as PortraitFrameKey);

const CORE_MID_8: PortraitFrameKey[] = [
  'r3_right', 'r3_downright', 'r3_down', 'r3_downleft',
  'r3_left', 'r3_upleft', 'r3_up', 'r3_upright',
];

const CORE_OUTER_8: PortraitFrameKey[] = [
  'right', 'downright', 'down', 'downleft',
  'left', 'upleft', 'up', 'upright',
];

// 169 identity-locked & tripod-locked 640x640 studio frames:
// 97 gaze poses (6 rings x 16 compass) + 24 core reactions + 48 full-directional blink/smile/closed-smile frames!
// ?v=5 locks V5 gaze; ?v=6 locks V6 braces reactions; ?v=7 busts cache for all 49 directional alive blink/smile frames.
const PORTRAIT_FRAMES: Record<PortraitFrameKey, string> = (() => {
  const map = { rest: '/images/portrait/rest.webp' } as Record<PortraitFrameKey, string>;
  for (const c of COMPASS_16) {
    map[c] = `/images/portrait/${c}.webp?v=5`;
    for (const prefix of ['r1', 'r2', 'r3', 'r4', 'r5'] as const) {
      map[`${prefix}_${c}`] = `/images/portrait/${prefix}_${c}.webp?v=5`;
    }
  }
  for (const r of REACTION_KEYS) {
    map[r] = `/images/portrait/${r}.webp?v=${r === 'closed_smile' ? '7' : '6'}`;
  }
  for (const d of DIRS_8) {
    map[`closed_${d}`] = `/images/portrait/closed_${d}.webp?v=7`;
    map[`closed_r3_${d}`] = `/images/portrait/closed_r3_${d}.webp?v=7`;
    map[`smile_${d}`] = `/images/portrait/smile_${d}.webp?v=7`;
    map[`smile_r3_${d}`] = `/images/portrait/smile_r3_${d}.webp?v=7`;
    map[`closed_smile_${d}`] = `/images/portrait/closed_smile_${d}.webp?v=7`;
    map[`closed_smile_r3_${d}`] = `/images/portrait/closed_smile_r3_${d}.webp?v=7`;
  }
  return map;
})();

// 4-wave progressive preloader (0ms LCP for rest.webp -> Wave 1 core -> Wave 2 directional blink/smile -> Wave 3 mid alive -> Wave 4 ultra-fine rings)
const WAVE_1_FRAMES: PortraitFrameKey[] = [
  ...CORE_MID_8,
  ...CORE_OUTER_8,
  ...REACTION_KEYS,
  'smile_left',
  'smile_right',
];

const WAVE_2_FRAMES: PortraitFrameKey[] = [
  ...RING_6_KEYS.filter((k) => !CORE_OUTER_8.includes(k)),
  ...RING_3_KEYS.filter((k) => !CORE_MID_8.includes(k)),
  ...CLOSED_OUTER_8,
  ...SMILE_OUTER_8.filter((k) => k !== 'smile_left' && k !== 'smile_right'),
  ...RING_1_KEYS,
  ...RING_5_KEYS,
];

const WAVE_3_FRAMES: PortraitFrameKey[] = [
  ...CLOSED_MID_8,
  ...SMILE_MID_8,
  ...CLOSED_SMILE_OUTER_8,
  ...CLOSED_SMILE_MID_8,
];

const WAVE_4_FRAMES: PortraitFrameKey[] = [
  ...RING_2_KEYS,
  ...RING_4_KEYS,
];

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

/**
 * 97-position 6-ring x 16-compass cinema-smooth tripod-locked gaze resolver:
 * Ring 0 (r < 0.06):  rest
 * Ring 1 (0.06..0.19): 16-compass subtle eye-lead ring (t=0.17, 22.5° steps)
 * Ring 2 (0.19..0.34): 16-compass early turn ring      (t=0.34, 22.5° steps)
 * Ring 3 (0.34..0.50): 16-compass mid-turn ring        (t=0.50, 22.5° steps)
 * Ring 4 (0.50..0.66): 16-compass mid-deep ring        (t=0.67, 22.5° steps)
 * Ring 5 (0.66..0.82): 16-compass deep turn ring       (t=0.84, 22.5° steps)
 * Ring 6 (r >= 0.82):  16-compass full outer ring      (t=1.00, 22.5° steps)
 */
function resolveSixRingGaze(nx: number, ny: number): PortraitFrameKey {
  const dist = Math.hypot(nx, ny);
  if (dist < 0.06) return 'rest';

  const deg = ((Math.atan2(ny, nx) * (180 / Math.PI)) + 360) % 360;
  const idx16 = Math.round(deg / 22.5) % 16;

  if (dist < 0.19) return RING_1_KEYS[idx16];
  if (dist < 0.34) return RING_2_KEYS[idx16];
  if (dist < 0.50) return RING_3_KEYS[idx16];
  if (dist < 0.66) return RING_4_KEYS[idx16];
  if (dist < 0.82) return RING_5_KEYS[idx16];
  return RING_6_KEYS[idx16];
}

/** Graceful core 2-ring fallback while Wave 2/3 intermediate frames are still decoding */
function resolveCoreFallback(nx: number, ny: number): PortraitFrameKey {
  const dist = Math.hypot(nx, ny);
  if (dist < 0.12) return 'rest';
  const deg = ((Math.atan2(ny, nx) * (180 / Math.PI)) + 360) % 360;
  const idx8 = Math.round(deg / 45) % 8;
  return dist < 0.52 ? CORE_MID_8[idx8] : CORE_OUTER_8[idx8];
}

function resolveDir8(nx: number, ny: number): Dir8 {
  const deg = ((Math.atan2(ny, nx) * (180 / Math.PI)) + 360) % 360;
  return DIRS_8[Math.round(deg / 45) % 8];
}

/** Resolves a zero-head-snap directional braces smile matching the current gaze angle */
function resolveDirectionalSmile(nx: number, ny: number): PortraitFrameKey {
  const dist = Math.hypot(nx, ny);
  if (dist < 0.24) return 'smile';
  const d = resolveDir8(nx, ny);
  return dist < 0.66 ? (`smile_r3_${d}` as PortraitFrameKey) : (`smile_${d}` as PortraitFrameKey);
}

/** Resolves a zero-head-snap directional blink matching the current gaze angle (works both neutral and while smiling!) */
function resolveDirectionalBlink(
  nx: number,
  ny: number,
  isSmiling: boolean,
  phase: 'half' | 'closed'
): PortraitFrameKey {
  const dist = Math.hypot(nx, ny);
  if (isSmiling) {
    if (dist < 0.24) return 'closed_smile';
    const d = resolveDir8(nx, ny);
    return dist < 0.66
      ? (`closed_smile_r3_${d}` as PortraitFrameKey)
      : (`closed_smile_${d}` as PortraitFrameKey);
  }
  if (dist < 0.24) {
    return phase === 'half' ? 'half_blink' : 'closed';
  }
  const d = resolveDir8(nx, ny);
  return dist < 0.66 ? (`closed_r3_${d}` as PortraitFrameKey) : (`closed_${d}` as PortraitFrameKey);
}

export default function InteractivePortrait({
  theme,
  soundEnabled = true,
  themeTransitionDirection = null,
  className = '',
}: InteractivePortraitProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const activeImgRef = useRef<HTMLImageElement | null>(null);
  const warpCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const warpRendererRef = useRef<FaceRubberWarpRenderer | null>(null);
  const warpActiveRef = useRef(false);
  const lightSpotRef = useRef<HTMLDivElement | null>(null);
  const tensionGlowRef = useRef<HTMLDivElement | null>(null);

  const [overrideExpression, setOverrideExpression] = useState<PortraitFrameKey | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [animFx, setAnimFx] = useState<'none' | 'ouch' | 'lightning' | 'fear'>('none');
  const [ripples, setRipples] = useState<RippleWave[]>([]);
  const [bursts, setBursts] = useState<ImpactBurst[]>([]);

  const reducedMotionRef = useRef(false);
  const soundEnabledRef = useRef(soundEnabled);
  const targetRef = useRef({ nx: 0, ny: 0 });
  const currentRef = useRef({ nx: 0, ny: 0 });
  const gazeFrameRef = useRef<PortraitFrameKey>('rest');
  const displayedFrameRef = useRef<PortraitFrameKey>('rest');
  const decodedFramesRef = useRef<Set<PortraitFrameKey>>(new Set(['rest']));
  const preloadedImgsRef = useRef<HTMLImageElement[]>([]);
  const preloadedImgMapRef = useRef<Map<PortraitFrameKey, HTMLImageElement>>(new Map());
  const rafRef = useRef<number | null>(null);
  const springRafRef = useRef<number | null>(null);
  const isSpringingRef = useRef(false);
  const touchRelaxTimerRef = useRef<number | null>(null);
  const idleCenterTimerRef = useRef<number | null>(null);
  const pokeTimesRef = useRef<number[]>([]);
  const friendlyTapCountRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const isHoveredRef = useRef(false);
  const isPullingRef = useRef(false);
  const overrideRef = useRef<PortraitFrameKey | null>(null);
  const blinkPhaseRef = useRef<'half' | 'closed' | null>(null);
  const idleSmileStageRef = useRef<'lead' | 'full' | null>(null);

  // Localized WebGL face-putty rubber warp state (Super Mario 64 style cheek/brow/chin stretch!)
  const faceWarpRef = useRef({
    grabU: 0.5,
    grabV: 0.45,
    pullU: 0,
    pullV: 0,
    velU: 0,
    velV: 0,
    radius: 0.195,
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

  // Lazy WebGL localized face-warp helper (initializes ONLY on first grab/poke -> 0% idle GPU cost!)
  const ensureWarpRenderer = useCallback((): FaceRubberWarpRenderer | null => {
    if (reducedMotionRef.current) return null;
    if (warpRendererRef.current?.isReady()) return warpRendererRef.current;
    const canvas = warpCanvasRef.current;
    if (!canvas) return null;
    const renderer = new FaceRubberWarpRenderer(canvas);
    if (!renderer.isReady()) return null;
    warpRendererRef.current = renderer;
    return renderer;
  }, []);

  const uploadFrameToWarp = useCallback(
    (frameKey: PortraitFrameKey, force = false): boolean => {
      const renderer = warpRendererRef.current;
      if (!renderer?.isReady()) return false;
      const cached = preloadedImgMapRef.current.get(frameKey);
      if (cached && cached.complete && cached.naturalWidth > 0) {
        return renderer.uploadImage(cached, force);
      }
      const domImg = activeImgRef.current;
      if (domImg && domImg.complete && domImg.naturalWidth > 0) {
        return renderer.uploadImage(domImg, force);
      }
      return false;
    },
    []
  );

  const setWarpCanvasVisible = useCallback((visible: boolean) => {
    warpActiveRef.current = visible;
    if (warpCanvasRef.current) {
      warpCanvasRef.current.style.opacity = visible ? '1' : '0';
    }
  }, []);

  // Zero-re-render direct DOM frame painter (also live-syncs WebGL texture when face putty is bouncing!)
  const paintFrameDirect = useCallback(
    (frameKey: PortraitFrameKey) => {
      const changed = displayedFrameRef.current !== frameKey;
      if (changed) {
        displayedFrameRef.current = frameKey;
        const el = activeImgRef.current;
        if (el) {
          el.src = PORTRAIT_FRAMES[frameKey];
          // Tripod-locked 1.000x across all gaze, blink, smile, and wink frames (subtle recoil punch ONLY on ouch/shock!)
          const sc =
            frameKey === 'ouch' ||
            frameKey === 'ouch_squint' ||
            frameKey === 'ouch_left' ||
            frameKey === 'ouch_right'
              ? '1.018'
              : frameKey === 'ouch_3' ||
                  frameKey === 'mid_ouch' ||
                  frameKey === 'shocked' ||
                  frameKey === 'shock_3'
                ? '1.012'
                : frameKey === 'shock_upleft' ||
                    frameKey === 'shock_upright' ||
                    frameKey === 'mid_shocked'
                  ? '1.006'
                  : '1';
          el.style.transform = sc === '1' ? '' : `scale(${sc})`;
        }
      }

      if (warpActiveRef.current && warpRendererRef.current?.isReady()) {
        if (uploadFrameToWarp(frameKey)) {
          const fw = faceWarpRef.current;
          warpRendererRef.current.render(fw.grabU, fw.grabV, fw.pullU, fw.pullV, fw.radius);
        }
      }
    },
    [uploadFrameToWarp]
  );

  // Single deterministic live frame resolver:
  // Priority: active reaction override > directional blink (works at ANY angle & while smiling!) >
  // spontaneous directional braces smile (works at ANY angle!) > hover smile > 97-pose 6-ring gaze.
  const resolveAndPaintLiveFrame = useCallback(() => {
    if (overrideRef.current) {
      paintFrameDirect(overrideRef.current);
      return;
    }

    const cur = currentRef.current;
    const dist = Math.hypot(cur.nx, cur.ny);
    const decoded = decodedFramesRef.current;

    // Resolve open-eyed base frame (either smiling across all sides or neutral 6-ring gaze)
    let baseFrame: PortraitFrameKey;
    const smileStage = idleSmileStageRef.current;
    const isSmilingNow = smileStage === 'full' || (isHoveredRef.current && dist < 0.14);

    if (smileStage === 'lead') {
      if (dist < 0.24) {
        baseFrame = decoded.has('smile_3') ? 'smile_3' : decoded.has('soft_smile') ? 'soft_smile' : 'rest';
      } else {
        const dirSmile = resolveDirectionalSmile(cur.nx, cur.ny);
        baseFrame = decoded.has(dirSmile) ? dirSmile : resolveCoreFallback(cur.nx, cur.ny);
      }
    } else if (smileStage === 'full') {
      const dirSmile = resolveDirectionalSmile(cur.nx, cur.ny);
      if (decoded.has(dirSmile)) {
        baseFrame = dirSmile;
      } else {
        const outerFallback = dist < 0.24 ? 'smile' : (`smile_${resolveDir8(cur.nx, cur.ny)}` as PortraitFrameKey);
        baseFrame = decoded.has(outerFallback)
          ? outerFallback
          : decoded.has('smile') && dist < 0.35
            ? 'smile'
            : resolveCoreFallback(cur.nx, cur.ny);
      }
    } else if (isHoveredRef.current && dist < 0.08) {
      baseFrame = decoded.has('smile') ? 'smile' : 'rest';
    } else if (isHoveredRef.current && dist < 0.14) {
      baseFrame = decoded.has('smile_3') ? 'smile_3' : 'smile';
    } else if (isHoveredRef.current && dist < 0.20) {
      baseFrame = decoded.has('soft_smile') ? 'soft_smile' : 'rest';
    } else if (isHoveredRef.current && dist < 0.27) {
      const sideSmile = resolveDirectionalSmile(cur.nx, cur.ny);
      baseFrame = decoded.has(sideSmile) ? sideSmile : decoded.has('smile_1') ? 'smile_1' : 'rest';
    } else {
      const ideal = resolveSixRingGaze(cur.nx, cur.ny);
      if (decoded.has(ideal)) {
        baseFrame = ideal;
      } else {
        const fallback = resolveCoreFallback(cur.nx, cur.ny);
        baseFrame = decoded.has(fallback) ? fallback : 'rest';
      }
    }

    gazeFrameRef.current = baseFrame;

    // Apply zero-head-snap directional blink on top of ANY gaze angle (neutral OR smiling!)
    const blinkPhase = blinkPhaseRef.current;
    if (blinkPhase) {
      const idealBlink = resolveDirectionalBlink(cur.nx, cur.ny, isSmilingNow, blinkPhase);
      if (decoded.has(idealBlink)) {
        paintFrameDirect(idealBlink);
        return;
      }
      // Graceful outer fallback if mid-ring blink isn't decoded yet
      if (dist >= 0.24) {
        const d = resolveDir8(cur.nx, cur.ny);
        const outerBlink = (isSmilingNow ? `closed_smile_${d}` : `closed_${d}`) as PortraitFrameKey;
        if (decoded.has(outerBlink)) {
          paintFrameDirect(outerBlink);
          return;
        }
      }
    }

    paintFrameDirect(baseFrame);
  }, [paintFrameDirect]);

  useEffect(() => {
    overrideRef.current = overrideExpression;
    resolveAndPaintLiveFrame();
  }, [overrideExpression, resolveAndPaintLiveFrame]);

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

  // 60fps Hooke's Law localized face-putty spring bounce-back inside WebGL (frame stays rock-solid still!)
  const launchFaceWarpSpring = useCallback(
    (onSettled?: () => void) => {
      const renderer = warpRendererRef.current;
      if (reducedMotionRef.current || !renderer?.isReady()) {
        faceWarpRef.current.pullU = 0;
        faceWarpRef.current.pullV = 0;
        faceWarpRef.current.velU = 0;
        faceWarpRef.current.velV = 0;
        setWarpCanvasVisible(false);
        onSettled?.();
        return;
      }

      stopRubberSpring();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      isSpringingRef.current = true;
      setWarpCanvasVisible(true);
      let lastTime = performance.now();

      // Juicy silicone-rubber snap-back constants (snappy first return + 3 soft jelly wobbles!)
      const k = 335;
      const c = 10.8;

      const step = (now: number) => {
        if (!isSpringingRef.current) return;
        const dt = Math.min(0.032, Math.max(0.004, (now - lastTime) / 1000));
        lastTime = now;

        const fw = faceWarpRef.current;
        fw.velU += (-k * fw.pullU - c * fw.velU) * dt;
        fw.velV += (-k * fw.pullV - c * fw.velV) * dt;
        fw.pullU += fw.velU * dt;
        fw.pullV += fw.velV * dt;

        uploadFrameToWarp(displayedFrameRef.current);
        renderer.render(fw.grabU, fw.grabV, fw.pullU, fw.pullV, fw.radius);

        const energy =
          Math.hypot(fw.pullU, fw.pullV) + Math.hypot(fw.velU, fw.velV) * 0.04;

        if (energy < 0.0009) {
          fw.pullU = 0;
          fw.pullV = 0;
          fw.velU = 0;
          fw.velV = 0;
          isSpringingRef.current = false;
          springRafRef.current = null;
          setWarpCanvasVisible(false);
          onSettled?.();
          return;
        }

        springRafRef.current = window.requestAnimationFrame(step);
      };

      springRafRef.current = window.requestAnimationFrame(step);
    },
    [setWarpCanvasVisible, stopRubberSpring, uploadFrameToWarp]
  );

  // Trigger a tiny localized jelly cheek poke ripple on click/double-click without distorting the card box!
  const triggerPokeJelly = useCallback(
    (pctX: number, pctY: number, strength = 0.045) => {
      const renderer = ensureWarpRenderer();
      if (!renderer?.isReady()) return;
      const fw = faceWarpRef.current;
      fw.grabU = Math.max(0.15, Math.min(0.85, pctX / 100));
      fw.grabV = Math.max(0.15, Math.min(0.85, pctY / 100));
      fw.radius = 0.22;
      fw.pullU = (pctX < 50 ? 1 : -1) * strength;
      fw.pullV = strength * 0.55;
      fw.velU = -fw.pullU * 8;
      fw.velV = -fw.pullV * 8;
      uploadFrameToWarp(displayedFrameRef.current, true);
      launchFaceWarpSpring();
    },
    [ensureWarpRenderer, launchFaceWarpSpring, uploadFrameToWarp]
  );

  // 2-Wave Progressive GPU-Decoded Preloader (0ms LCP block for rest.webp, silky 82-frame bitmap cache!)
  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cancelled = false;
    const retained: HTMLImageElement[] = [];
    const imgMap = preloadedImgMapRef.current;

    // Cache rest.webp handle immediately for zero-stall WebGL uploads
    const restImg = new window.Image();
    restImg.decoding = 'async';
    restImg.src = PORTRAIT_FRAMES.rest;
    imgMap.set('rest', restImg);
    retained.push(restImg);

    const preloadKeys = (keys: PortraitFrameKey[]) => {
      keys.forEach((key) => {
        if (decodedFramesRef.current.has(key) && imgMap.has(key)) return;
        const img = new window.Image();
        img.decoding = 'async';
        const markReady = () => {
          if (cancelled) return;
          decodedFramesRef.current.add(key);
          imgMap.set(key, img);
        };
        img.onload = () => {
          if (typeof img.decode === 'function') {
            img.decode().then(markReady).catch(markReady);
          } else {
            markReady();
          }
        };
        img.src = PORTRAIT_FRAMES[key];
        retained.push(img);
      });
    };

    // Wave 1: Core poses + multi-stage reactions + center closed_smile right after initial paint
    const wave1Timer = window.setTimeout(() => {
      preloadKeys(WAVE_1_FRAMES);
    }, 90);

    // Wave 2: Outer half-angles + directional outer blinks & smiles + Ring 1 & Ring 5
    const wave2Timer = window.setTimeout(() => {
      preloadKeys(WAVE_2_FRAMES);
    }, 340);

    // Wave 3: Mid-ring directional blinks, smiles, and blink-while-smiling frames
    const wave3Timer = window.setTimeout(() => {
      preloadKeys(WAVE_3_FRAMES);
    }, 680);

    // Wave 4: Ultra-fine Ring 2 & Ring 4 intermediate frames completing all 169 studio frames
    const wave4Timer = window.setTimeout(() => {
      preloadKeys(WAVE_4_FRAMES);
    }, 1050);

    preloadedImgsRef.current = retained;

    const soundPreloadTimer = window.setTimeout(() => {
      preloadPortraitSounds();
    }, 1250);

    return () => {
      cancelled = true;
      window.clearTimeout(wave1Timer);
      window.clearTimeout(wave2Timer);
      window.clearTimeout(wave3Timer);
      window.clearTimeout(wave4Timer);
      window.clearTimeout(soundPreloadTimer);
      preloadedImgsRef.current = [];
      imgMap.clear();
      warpRendererRef.current?.dispose();
      warpRendererRef.current = null;
      clearScheduledTimers();
      stopRubberSpring();
      if (touchRelaxTimerRef.current !== null) {
        window.clearTimeout(touchRelaxTimerRef.current);
      }
      if (idleCenterTimerRef.current !== null) {
        window.clearTimeout(idleCenterTimerRef.current);
      }
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [clearScheduledTimers, stopRubberSpring]);

  // Natural Anywhere-Angle Idle Blinking (works at center AND every side angle, neutral OR while smiling!)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const subTimers = new Set<number>();
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        subTimers.delete(id);
        fn();
      }, ms);
      subTimers.add(id);
      return id;
    };

    const runSingleBlink = (onDone: () => void) => {
      const dist = Math.hypot(currentRef.current.nx, currentRef.current.ny);
      const isSmilingNow =
        idleSmileStageRef.current === 'full' || (isHoveredRef.current && dist < 0.14);

      if (!isSmilingNow && dist < 0.24) {
        // Silky 3-phase center blink (half_blink -> closed -> half_blink -> open)
        blinkPhaseRef.current = 'half';
        resolveAndPaintLiveFrame();
        later(() => {
          blinkPhaseRef.current = 'closed';
          resolveAndPaintLiveFrame();
          later(() => {
            blinkPhaseRef.current = 'half';
            resolveAndPaintLiveFrame();
            later(() => {
              blinkPhaseRef.current = null;
              resolveAndPaintLiveFrame();
              onDone();
            }, 46);
          }, 96);
        }, 42);
      } else {
        // Zero-head-snap directional blink (works while looking ANY side OR while smiling!)
        blinkPhaseRef.current = 'closed';
        resolveAndPaintLiveFrame();
        later(() => {
          blinkPhaseRef.current = null;
          resolveAndPaintLiveFrame();
          onDone();
        }, isSmilingNow ? 135 : 118);
      }
    };

    const scheduleBlink = (customWaitMs?: number) => {
      const waitMs = customWaitMs ?? 2800 + Math.random() * 2400;
      later(() => {
        if (
          !overrideRef.current &&
          !isPullingRef.current &&
          !isSpringingRef.current &&
          !document.hidden
        ) {
          const doDoubleBlink = Math.random() < 0.22;
          runSingleBlink(() => {
            if (
              doDoubleBlink &&
              !overrideRef.current &&
              !isPullingRef.current &&
              !isSpringingRef.current &&
              !document.hidden
            ) {
              later(() => runSingleBlink(() => scheduleBlink()), 175);
            } else {
              scheduleBlink();
            }
          });
        } else {
          scheduleBlink(850);
        }
      }, waitMs);
    };

    scheduleBlink(2400 + Math.random() * 1400);
    return () => {
      subTimers.forEach((id) => window.clearTimeout(id));
      subTimers.clear();
      blinkPhaseRef.current = null;
    };
  }, [resolveAndPaintLiveFrame]);

  // Natural Anywhere-Angle Spontaneous Smile (holds warm braces smile for ~2.6-3.7s even while tracking ANY side!)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const subTimers = new Set<number>();
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        subTimers.delete(id);
        fn();
      }, ms);
      subTimers.add(id);
      return id;
    };

    const scheduleSmile = (customWaitMs?: number) => {
      const waitMs = customWaitMs ?? 5600 + Math.random() * 3800;
      later(() => {
        if (
          !overrideRef.current &&
          !isPullingRef.current &&
          !isSpringingRef.current &&
          !document.hidden
        ) {
          const holdMs = 2600 + Math.random() * 1100;
          const doHappyBlink = Math.random() < 0.48;

          // Smooth lead-in -> full directional braces smile (tracks cursor smoothly across all sides!)
          idleSmileStageRef.current = 'lead';
          resolveAndPaintLiveFrame();

          later(() => {
            if (overrideRef.current || isPullingRef.current || isSpringingRef.current) {
              idleSmileStageRef.current = null;
              scheduleSmile(3500);
              return;
            }
            idleSmileStageRef.current = 'full';
            resolveAndPaintLiveFrame();

            // Soft happy closed-eyes blink halfway through ~half of spontaneous smiles
            if (doHappyBlink) {
              later(() => {
                if (
                  idleSmileStageRef.current === 'full' &&
                  !overrideRef.current &&
                  !isPullingRef.current &&
                  !isSpringingRef.current &&
                  !blinkPhaseRef.current &&
                  !document.hidden
                ) {
                  blinkPhaseRef.current = 'closed';
                  resolveAndPaintLiveFrame();
                  later(() => {
                    blinkPhaseRef.current = null;
                    resolveAndPaintLiveFrame();
                  }, 165);
                }
              }, Math.round(holdMs * 0.45));
            }

            // Smooth relax back to neutral after holding the smile for ~2.6-3.7 seconds
            later(() => {
              if (idleSmileStageRef.current === 'full') {
                idleSmileStageRef.current = 'lead';
                resolveAndPaintLiveFrame();
                later(() => {
                  idleSmileStageRef.current = null;
                  resolveAndPaintLiveFrame();
                  scheduleSmile();
                }, 85);
              } else {
                idleSmileStageRef.current = null;
                scheduleSmile();
              }
            }, holdMs);
          }, 75);
        } else {
          scheduleSmile(2200);
        }
      }, waitMs);
    };

    // First welcoming braces smile arrives ~3.4-4.6s after load!
    scheduleSmile(3400 + Math.random() * 1200);
    return () => {
      subTimers.forEach((id) => window.clearTimeout(id));
      subTimers.clear();
      idleSmileStageRef.current = null;
    };
  }, [resolveAndPaintLiveFrame]);

  // Theme-Synced Emotional Reactions + Real Vocal SFX (with smooth multi-frame video arcs!)
  useEffect(() => {
    if (!themeTransitionDirection) return;

    clearScheduledTimers();
    stopRubberSpring();
    idleSmileStageRef.current = null;
    blinkPhaseRef.current = null;
    setWarpCanvasVisible(false);
    setIsPulling(false);
    if (tensionGlowRef.current) tensionGlowRef.current.style.opacity = '0';

    if (themeTransitionDirection === 'to-light') {
      // 13-frame cinematic electric startle arc ("Gagi, nakakatakot!" — eyes fly open & track lightning bolts!)
      schedule(() => {
        setOverrideExpression('shock_1');
        setAnimFx('lightning');
        if (soundEnabledRef.current) playPortraitStartleSound();
      }, 28);
      schedule(() => setOverrideExpression('mid_shocked'), 68);
      schedule(() => setOverrideExpression('shock_3'), 112);
      schedule(() => setOverrideExpression('shocked'), 162);
      schedule(() => setOverrideExpression('shock_upright'), 470);
      schedule(() => setOverrideExpression('shock_upleft'), 770);
      schedule(() => setOverrideExpression('shocked'), 1050);
      schedule(() => setOverrideExpression('shock_3'), 1330);
      schedule(() => setOverrideExpression('mid_shocked'), 1470);
      schedule(() => setOverrideExpression('shock_1'), 1580);
      schedule(() => setOverrideExpression('half_blink'), 1665);
      schedule(() => setOverrideExpression('closed'), 1715);
      schedule(() => setOverrideExpression('half_blink'), 1815);
      schedule(() => {
        setOverrideExpression(null);
        setAnimFx('none');
      }, 1870);
    } else if (themeTransitionDirection === 'to-dark') {
      // 15-frame nervous darkness look-around arc ("Hala, dilim!" — genuinely scared wide eyes sweeping the dark!)
      schedule(() => {
        setOverrideExpression('shock_1');
        setAnimFx('fear');
        if (soundEnabledRef.current) playPortraitFearSound();
      }, 35);
      schedule(() => setOverrideExpression('mid_shocked'), 78);
      schedule(() => setOverrideExpression('shock_3'), 125);
      schedule(() => setOverrideExpression('shocked'), 175);
      schedule(() => setOverrideExpression('shock_left'), 300);
      schedule(() => setOverrideExpression('shock_upleft'), 440);
      schedule(() => setOverrideExpression('shock_3'), 590);
      schedule(() => setOverrideExpression('shock_upright'), 710);
      schedule(() => setOverrideExpression('shock_right'), 850);
      schedule(() => setOverrideExpression('shocked'), 985);
      schedule(() => setOverrideExpression('ouch_squint'), 1120);
      schedule(() => setOverrideExpression('half_blink'), 1295);
      schedule(() => setOverrideExpression('closed'), 1345);
      schedule(() => setOverrideExpression('half_blink'), 1435);
      schedule(() => {
        setOverrideExpression(null);
        setAnimFx('none');
      }, 1490);
    }
  }, [themeTransitionDirection, clearScheduledTimers, schedule, stopRubberSpring]);

  // Ultra-smooth 60fps 3D tilt + 57-position 4-ring x 16-compass ZERO-RE-RENDER frame scrub (auto-sleeps when settled!)
  const startAnimationLoop = useCallback(() => {
    if (rafRef.current !== null || isPullingRef.current || isSpringingRef.current) return;

    const tick = () => {
      if (isPullingRef.current || isSpringingRef.current) {
        rafRef.current = null;
        return;
      }

      const cur = currentRef.current;
      const tgt = targetRef.current;
      // Silky cinema-grade follow easing so quick mouse sweeps glide smoothly through ALL 6 rings & 16 compass angles!
      const ease = 0.145;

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
        tiltRef.current.style.transformOrigin = '50% 50%';
        tiltRef.current.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      }

      if (lightSpotRef.current) {
        const lx = 50 + cur.nx * 36;
        const ly = 45 + cur.ny * 36;
        lightSpotRef.current.style.background = `radial-gradient(circle at ${lx.toFixed(1)}% ${ly.toFixed(1)}%, rgba(99, 102, 241, 0.22) 0%, rgba(56, 189, 248, 0.1) 36%, transparent 70%)`;
      }

      if (!overrideRef.current) {
        resolveAndPaintLiveFrame();
      }

      if (!settled) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [resolveAndPaintLiveFrame]);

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

      // If cursor stops moving for 2 seconds, smoothly return gaze & head back straight ahead
      if (idleCenterTimerRef.current !== null) {
        window.clearTimeout(idleCenterTimerRef.current);
      }
      idleCenterTimerRef.current = window.setTimeout(() => {
        idleCenterTimerRef.current = null;
        if (!isPullingRef.current && !isSpringingRef.current) {
          targetRef.current = { nx: 0, ny: 0 };
          startAnimationLoop();
        }
      }, 2000);
    };

    const handleMouseLeaveWindow = () => {
      if (idleCenterTimerRef.current !== null) {
        window.clearTimeout(idleCenterTimerRef.current);
        idleCenterTimerRef.current = null;
      }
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
      if (idleCenterTimerRef.current !== null) {
        window.clearTimeout(idleCenterTimerRef.current);
        idleCenterTimerRef.current = null;
      }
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
      idleSmileStageRef.current = null;
      blinkPhaseRef.current = null;
      setOverrideExpression(expr);
      setAnimFx(fx);

      if (expr === 'ouch') {
        if (soundEnabledRef.current) playPortraitSnapHurtSound(fromStretch, stretchIntensity);
        if (rippleCoords) {
          spawnRipple(rippleCoords.x, rippleCoords.y, 'impact');
          spawnImpactBurst(rippleCoords.x, rippleCoords.y);
        }
        // Directional 11-frame video wince & recoil away from the poke/pull side ("Aray ko!")
        const recoilDir: PortraitFrameKey =
          (rippleCoords?.x ?? 50) < 50 ? 'ouch_right' : 'ouch_left';

        if (fromStretch) {
          setOverrideExpression('ouch_squint');
          schedule(() => setOverrideExpression('ouch'), 110);
          schedule(() => setOverrideExpression(recoilDir), 255);
          schedule(() => setOverrideExpression('ouch_3'), 430);
          schedule(() => setOverrideExpression('mid_ouch'), 590);
          schedule(() => setOverrideExpression('ouch_1'), 730);
        } else {
          setOverrideExpression('ouch_1');
          schedule(() => setOverrideExpression('mid_ouch'), 38);
          schedule(() => setOverrideExpression('ouch_3'), 78);
          schedule(() => setOverrideExpression('ouch_squint'), 125);
          schedule(() => setOverrideExpression(recoilDir), 270);
          schedule(() => setOverrideExpression('ouch'), 440);
          schedule(() => setOverrideExpression('mid_ouch'), 625);
          schedule(() => setOverrideExpression('ouch_1'), 755);
        }

        schedule(() => setOverrideExpression('half_blink'), durationMs - 45);
        schedule(() => setOverrideExpression('closed'), durationMs);
        schedule(() => setOverrideExpression('half_blink'), durationMs + 95);
        schedule(() => {
          setOverrideExpression(null);
          setAnimFx('none');
        }, durationMs + 148);
      } else {
        if (soundEnabledRef.current) playPortraitPokeSmileSound();
        if (rippleCoords) spawnRipple(rippleCoords.x, rippleCoords.y, 'soft');
        friendlyTapCountRef.current += 1;

        // Every 2nd friendly click/tap (or tapping near the eyes) triggers a cheeky studio wink!
        const shouldWink =
          friendlyTapCountRef.current % 2 === 0 || (rippleCoords ? rippleCoords.y < 46 : false);

        if (shouldWink) {
          setOverrideExpression('smile_1');
          schedule(() => setOverrideExpression('soft_smile'), 45);
          schedule(() => setOverrideExpression('smile_3'), 95);
          schedule(() => setOverrideExpression('smile'), 145);
          schedule(() => setOverrideExpression('half_wink'), 250);
          schedule(() => setOverrideExpression('wink'), 305);
          schedule(() => setOverrideExpression('half_wink'), 645);
          schedule(() => setOverrideExpression('smile'), 705);
          schedule(() => setOverrideExpression('smile_3'), 840);
          schedule(() => setOverrideExpression('soft_smile'), 925);
          schedule(() => setOverrideExpression('smile_1'), 1000);
          schedule(() => {
            setOverrideExpression(null);
            setAnimFx('none');
          }, 1075);
        } else {
          const tapSideSmile: PortraitFrameKey =
            rippleCoords && rippleCoords.x < 40
              ? 'smile_left'
              : rippleCoords && rippleCoords.x > 60
                ? 'smile_right'
                : 'smile';
          setOverrideExpression('smile_1');
          schedule(() => setOverrideExpression('soft_smile'), 48);
          schedule(() => setOverrideExpression('smile_3'), 105);
          schedule(() => setOverrideExpression('smile'), 165);
          schedule(() => setOverrideExpression(tapSideSmile), 415);
          schedule(() => setOverrideExpression('smile_3'), 740);
          schedule(() => setOverrideExpression('soft_smile'), 855);
          schedule(() => setOverrideExpression('smile_1'), 950);
          schedule(() => {
            setOverrideExpression(null);
            setAnimFx('none');
          }, durationMs);
        }
      }
    },
    [clearScheduledTimers, schedule, spawnRipple, spawnImpactBurst]
  );

  // ============================================================================
  // SUPER MARIO 64-STYLE LOCALIZED ELASTIC FACE-PUTTY STRETCH + JELLY SNAP-BACK!
  // Card frame stays 100% locked still; ONLY the grabbed cheek/brow/chin stretches
  // smoothly in WebGL at 60fps, then jelly-bounces back into a tight ouch wince!
  // ============================================================================
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pctX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const pctY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));

    dragRef.current = {
      pointerId: e.pointerId,
      active: true,
      engaged: false,
      spokeStretch: false,
      startX: e.clientX,
      startY: e.clientY,
      maxDist: 0,
      lastDistForSfx: 0,
      lastX: pctX,
      lastY: pctY,
    };

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handlePointerMoveCard = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;

    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    const dist = Math.hypot(dx, dy);

    if (!d.engaged) {
      if (dist < (e.pointerType === 'touch' ? 8 : 6)) return;

      d.engaged = true;
      stopRubberSpring();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      // Lock the outer card frame completely flat & still — ONLY the face putty stretches!
      if (tiltRef.current) {
        tiltRef.current.style.transformOrigin = '50% 50%';
        tiltRef.current.style.transform =
          'perspective(1000px) rotateX(0deg) rotateY(0deg) translate3d(0px, 0px, 0)';
      }

      const fw = faceWarpRef.current;
      fw.grabU = Math.max(0.14, Math.min(0.86, d.lastX / 100));
      fw.grabV = Math.max(0.14, Math.min(0.86, d.lastY / 100));
      fw.radius = 0.195;
      fw.pullU = 0;
      fw.pullV = 0;
      fw.velU = 0;
      fw.velV = 0;

      const renderer = ensureWarpRenderer();
      if (renderer?.isReady()) {
        uploadFrameToWarp(displayedFrameRef.current, true);
        setWarpCanvasVisible(true);
      }

      setIsPulling(true);
      clearScheduledTimers();
    }

    if (dist > d.maxDist) d.maxDist = dist;

    // Direct ref opacity mutation (ZERO React re-render per drag pixel!)
    const tension = Math.min(1, dist / 150);
    if (tensionGlowRef.current) {
      tensionGlowRef.current.style.opacity = Math.min(0.88, 0.2 + tension * 0.68).toFixed(2);
    }

    // Real voice reaction once pulled into stretch ("Huy, wag mo 'ko hilahin!") + soft rubber creak
    if (soundEnabledRef.current) {
      if (dist > 26 && !d.spokeStretch) {
        d.spokeStretch = true;
        playPortraitStretchVoice();
      }
      if (Math.abs(dist - d.lastDistForSfx) > 20) {
        d.lastDistForSfx = dist;
        playPortraitStretchTick(tension);
      }
    }

    // Sticky 1:1 elastic UV pull near origin, smoothly saturating like high-tension silicone putty!
    const rect = e.currentTarget.getBoundingClientRect();
    const maxPull = 0.36;
    const rawU = (dx / Math.max(180, rect.width)) * 0.94;
    const rawV = (dy / Math.max(180, rect.height)) * 0.94;
    const pullU = Math.tanh(rawU / maxPull) * maxPull;
    const pullV = Math.tanh(rawV / maxPull) * maxPull;

    const fw = faceWarpRef.current;
    fw.pullU = pullU;
    fw.pullV = pullV;
    fw.radius = 0.195 + Math.min(0.035, Math.hypot(pullU, pullV) * 0.1);

    // Match the reference video: while stretched, Ar-jay's eyes stay OPEN looking right at the pulled spot!
    const idealFollow = resolveSixRingGaze(
      Math.max(-1, Math.min(1, dx / 90)),
      Math.max(-1, Math.min(1, dy / 90))
    );
    const liveFollowKey = decodedFramesRef.current.has(idealFollow)
      ? idealFollow
      : resolveCoreFallback(dx / 90, dy / 90);

    // Direct zero-re-render DOM + WebGL texture update
    paintFrameDirect(liveFollowKey);
    if (warpRendererRef.current?.isReady()) {
      uploadFrameToWarp(liveFollowKey);
      warpRendererRef.current.render(fw.grabU, fw.grabV, fw.pullU, fw.pullV, fw.radius);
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

      const fw = faceWarpRef.current;
      // Kick initial snap-back velocity inward for juicy rubber rebound!
      fw.velU = -fw.pullU * 5.2;
      fw.velV = -fw.pullV * 5.2;

      const intensity = Math.min(1.25, Math.max(0.55, d.maxDist / 115));
      const snapSideX = fw.pullU < 0 ? 32 : 68;

      if (!cancelled && d.maxDist > 14) {
        // Right as the stretched cheek snaps back -> squeezed-shut ouch_squint ("Aray ko!") + jelly wobble!
        triggerReaction('ouch', 980, 'ouch', { x: snapSideX, y: d.lastY }, true, intensity);
      } else {
        setOverrideExpression(null);
      }

      launchFaceWarpSpring(() => {
        targetRef.current = { nx: 0, ny: 0 };
        currentRef.current = { nx: 0, ny: 0 };
      });
      return;
    }

    if (cancelled) return;

    // Simple click / tap directly on portrait (localized micro-jelly poke, card frame stays steady!):
    const now = Date.now();
    pokeTimesRef.current = [...pokeTimesRef.current.filter((t) => now - t < 1600), now];

    if (pokeTimesRef.current.length >= 2) {
      triggerReaction('ouch', 980, 'ouch', { x: d.lastX, y: d.lastY }, false, 0.85);
      triggerPokeJelly(d.lastX, d.lastY, 0.075);
    } else {
      triggerReaction('smile', 1050, 'none', { x: d.lastX, y: d.lastY }, false, 0.5);
      triggerPokeJelly(d.lastX, d.lastY, 0.04);
    }
  };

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

      {/* Crisp 65-Frame Studio Portrait Card with True Rubber Stretch & Video-Smooth 4-Ring Tracking */}
      <div
        ref={tiltRef}
        onMouseEnter={() => {
          isHoveredRef.current = true;
          setIsHovered(true);
          startAnimationLoop();
        }}
        onMouseLeave={() => {
          isHoveredRef.current = false;
          setIsHovered(false);
          startAnimationLoop();
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMoveCard}
        onPointerUp={(e) => finishPointerInteraction(e, false)}
        onPointerCancel={(e) => finishPointerInteraction(e, true)}
        role="button"
        tabIndex={0}
        aria-label="Interactive 82-frame elastic face-putty portrait of Ar-jay Tabangin. Move cursor or tap anywhere on mobile to track eyes, click or double-click to react, grab and stretch any part of his face like rubber."
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerReaction('smile', 1050, 'none', { x: 50, y: 50 }, false);
            triggerPokeJelly(50, 48, 0.045);
          }
        }}
        style={{
          touchAction: 'none',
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
        {/* Base neutral frame underneath + Direct-DOM 0ms active frame on top (ZERO React re-render per gaze step!) */}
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
          ref={activeImgRef}
          src={PORTRAIT_FRAMES.rest}
          alt="Interactive portrait of Ar-jay Tabangin"
          width={640}
          height={640}
          draggable={false}
          className="relative z-10 h-full w-full object-cover object-top pointer-events-none transition-transform duration-150"
        />

        {/* Lazy-Initialized 60fps WebGL Localized Elastic Face-Putty Warp Overlay (0% idle GPU cost!) */}
        <canvas
          ref={warpCanvasRef}
          width={640}
          height={640}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-[15] h-full w-full block"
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
