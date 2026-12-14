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

export type PortraitFrameKey =
  | 'rest'
  // Ring 1 (r: 0.08..0.25): 8 subtle eye-lead frames (eyes glide before head turns!)
  | 'eye_right'
  | 'eye_downright'
  | 'eye_down'
  | 'eye_downleft'
  | 'eye_left'
  | 'eye_upleft'
  | 'eye_up'
  | 'eye_upright'
  // Ring 2 (r: 0.25..0.50): 16-compass half-turn gaze ring (every 22.5°)
  | 'mid_right'
  | 'mid_ese'
  | 'mid_downright'
  | 'mid_sse'
  | 'mid_down'
  | 'mid_ssw'
  | 'mid_downleft'
  | 'mid_wsw'
  | 'mid_left'
  | 'mid_wnw'
  | 'mid_upleft'
  | 'mid_nnw'
  | 'mid_up'
  | 'mid_nne'
  | 'mid_upright'
  | 'mid_ene'
  // Ring 3 (r: 0.50..0.76): 16-compass deep-mid transition ring (every 22.5°)
  | 'deep_right'
  | 'deep_ese'
  | 'deep_downright'
  | 'deep_sse'
  | 'deep_down'
  | 'deep_ssw'
  | 'deep_downleft'
  | 'deep_wsw'
  | 'deep_left'
  | 'deep_wnw'
  | 'deep_upleft'
  | 'deep_nnw'
  | 'deep_up'
  | 'deep_nne'
  | 'deep_upright'
  | 'deep_ene'
  // Ring 4 (r >= 0.76): 16-compass full-turn outer gaze ring (every 22.5°)
  | 'right'
  | 'ese'
  | 'downright'
  | 'sse'
  | 'down'
  | 'ssw'
  | 'downleft'
  | 'wsw'
  | 'left'
  | 'wnw'
  | 'upleft'
  | 'nnw'
  | 'up'
  | 'nne'
  | 'upright'
  | 'ene'
  // Expressive live states & cinematic multi-stage video reactions (25 expressive frames!)
  | 'half_blink'
  | 'closed'
  | 'smile_1'
  | 'soft_smile'
  | 'smile_3'
  | 'smile'
  | 'half_wink'
  | 'wink'
  | 'smile_left'
  | 'smile_right'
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

// 82 pixel-locked 640x640 studio portrait frames (4 rings x 16 compass angles + 25 cinematic reaction frames!)
const PORTRAIT_FRAMES: Record<PortraitFrameKey, string> = {
  rest: '/images/portrait/rest.webp',
  eye_right: '/images/portrait/eye_right.webp',
  eye_downright: '/images/portrait/eye_downright.webp',
  eye_down: '/images/portrait/eye_down.webp',
  eye_downleft: '/images/portrait/eye_downleft.webp',
  eye_left: '/images/portrait/eye_left.webp',
  eye_upleft: '/images/portrait/eye_upleft.webp',
  eye_up: '/images/portrait/eye_up.webp',
  eye_upright: '/images/portrait/eye_upright.webp',
  mid_right: '/images/portrait/mid_right.webp',
  mid_ese: '/images/portrait/mid_ese.webp',
  mid_downright: '/images/portrait/mid_downright.webp',
  mid_sse: '/images/portrait/mid_sse.webp',
  mid_down: '/images/portrait/mid_down.webp',
  mid_ssw: '/images/portrait/mid_ssw.webp',
  mid_downleft: '/images/portrait/mid_downleft.webp',
  mid_wsw: '/images/portrait/mid_wsw.webp',
  mid_left: '/images/portrait/mid_left.webp',
  mid_wnw: '/images/portrait/mid_wnw.webp',
  mid_upleft: '/images/portrait/mid_upleft.webp',
  mid_nnw: '/images/portrait/mid_nnw.webp',
  mid_up: '/images/portrait/mid_up.webp',
  mid_nne: '/images/portrait/mid_nne.webp',
  mid_upright: '/images/portrait/mid_upright.webp',
  mid_ene: '/images/portrait/mid_ene.webp',
  deep_right: '/images/portrait/deep_right.webp',
  deep_ese: '/images/portrait/deep_ese.webp',
  deep_downright: '/images/portrait/deep_downright.webp',
  deep_sse: '/images/portrait/deep_sse.webp',
  deep_down: '/images/portrait/deep_down.webp',
  deep_ssw: '/images/portrait/deep_ssw.webp?v=2',
  deep_downleft: '/images/portrait/deep_downleft.webp?v=2',
  deep_wsw: '/images/portrait/deep_wsw.webp',
  deep_left: '/images/portrait/deep_left.webp',
  deep_wnw: '/images/portrait/deep_wnw.webp',
  deep_upleft: '/images/portrait/deep_upleft.webp',
  deep_nnw: '/images/portrait/deep_nnw.webp',
  deep_up: '/images/portrait/deep_up.webp',
  deep_nne: '/images/portrait/deep_nne.webp',
  deep_upright: '/images/portrait/deep_upright.webp',
  deep_ene: '/images/portrait/deep_ene.webp',
  right: '/images/portrait/right.webp',
  ese: '/images/portrait/ese.webp',
  downright: '/images/portrait/downright.webp',
  sse: '/images/portrait/sse.webp',
  down: '/images/portrait/down.webp',
  ssw: '/images/portrait/ssw.webp?v=2',
  downleft: '/images/portrait/downleft.webp',
  wsw: '/images/portrait/wsw.webp',
  left: '/images/portrait/left.webp',
  wnw: '/images/portrait/wnw.webp?v=2',
  upleft: '/images/portrait/upleft.webp',
  nnw: '/images/portrait/nnw.webp',
  up: '/images/portrait/up.webp',
  nne: '/images/portrait/nne.webp',
  upright: '/images/portrait/upright.webp',
  ene: '/images/portrait/ene.webp',
  half_blink: '/images/portrait/half_blink.webp?v=3',
  closed: '/images/portrait/closed.webp?v=3',
  smile_1: '/images/portrait/smile_1.webp',
  soft_smile: '/images/portrait/soft_smile.webp',
  smile_3: '/images/portrait/smile_3.webp',
  smile: '/images/portrait/smile.webp',
  half_wink: '/images/portrait/half_wink.webp',
  wink: '/images/portrait/wink.webp',
  smile_left: '/images/portrait/smile_left.webp',
  smile_right: '/images/portrait/smile_right.webp',
  ouch_1: '/images/portrait/ouch_1.webp',
  mid_ouch: '/images/portrait/mid_ouch.webp',
  ouch_3: '/images/portrait/ouch_3.webp',
  ouch: '/images/portrait/ouch.webp',
  ouch_squint: '/images/portrait/ouch_squint.webp',
  ouch_left: '/images/portrait/ouch_left.webp',
  ouch_right: '/images/portrait/ouch_right.webp',
  shock_1: '/images/portrait/shock_1.webp',
  mid_shocked: '/images/portrait/mid_shocked.webp',
  shock_3: '/images/portrait/shock_3.webp',
  shocked: '/images/portrait/shocked.webp',
  shock_upleft: '/images/portrait/shock_upleft.webp',
  shock_upright: '/images/portrait/shock_upright.webp',
  shock_left: '/images/portrait/shock_left.webp',
  shock_right: '/images/portrait/shock_right.webp',
};

// Priority Wave 1 (core gaze + primary reaction anchors preloaded immediately after paint); Wave 2 preloads remaining frames cleanly in background!
const WAVE_1_FRAMES: PortraitFrameKey[] = [
  'mid_right', 'mid_downright', 'mid_down', 'mid_downleft', 'mid_left', 'mid_upleft', 'mid_up', 'mid_upright',
  'right', 'downright', 'down', 'downleft', 'left', 'upleft', 'up', 'upright',
  'half_blink', 'closed', 'smile_1', 'soft_smile', 'smile_3', 'smile', 'half_wink', 'wink',
  'ouch_1', 'mid_ouch', 'ouch_3', 'ouch', 'ouch_squint', 'ouch_left', 'ouch_right',
  'shock_1', 'mid_shocked', 'shock_3', 'shocked', 'shock_upleft', 'shock_upright', 'shock_left', 'shock_right',
];

const RING_1_KEYS: PortraitFrameKey[] = [
  'eye_right', 'eye_downright', 'eye_down', 'eye_downleft',
  'eye_left', 'eye_upleft', 'eye_up', 'eye_upright',
];

const RING_2_KEYS: PortraitFrameKey[] = [
  'mid_right', 'mid_ese', 'mid_downright', 'mid_sse',
  'mid_down', 'mid_ssw', 'mid_downleft', 'mid_wsw',
  'mid_left', 'mid_wnw', 'mid_upleft', 'mid_nnw',
  'mid_up', 'mid_nne', 'mid_upright', 'mid_ene',
];

const RING_3_KEYS: PortraitFrameKey[] = [
  'deep_right', 'deep_ese', 'deep_downright', 'deep_sse',
  'deep_down', 'deep_ssw', 'deep_downleft', 'deep_wsw',
  'deep_left', 'deep_wnw', 'deep_upleft', 'deep_nnw',
  'deep_up', 'deep_nne', 'deep_upright', 'deep_ene',
];

const RING_4_KEYS: PortraitFrameKey[] = [
  'right', 'ese', 'downright', 'sse',
  'down', 'ssw', 'downleft', 'wsw',
  'left', 'wnw', 'upleft', 'nnw',
  'up', 'nne', 'upright', 'ene',
];

const CORE_MID_8: PortraitFrameKey[] = [
  'mid_right', 'mid_downright', 'mid_down', 'mid_downleft',
  'mid_left', 'mid_upleft', 'mid_up', 'mid_upright',
];

const CORE_OUTER_8: PortraitFrameKey[] = [
  'right', 'downright', 'down', 'downleft',
  'left', 'upleft', 'up', 'upright',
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
 * 57-position 4-ring x 16-compass video-smooth gaze resolver:
 * Ring 0 (r < 0.08): rest
 * Ring 1 (0.08..0.25): 8 subtle eye-lead poses (eyes glide before head turns!)
 * Ring 2 (0.25..0.50): 16-compass half-turn poses (22.5° steps)
 * Ring 3 (0.50..0.76): 16-compass deep-mid poses (22.5° steps)
 * Ring 4 (r >= 0.76):  16-compass full-turn outer poses (22.5° steps)
 */
function resolveFourRingGaze(nx: number, ny: number): PortraitFrameKey {
  const dist = Math.hypot(nx, ny);
  if (dist < 0.08) return 'rest';

  const deg = ((Math.atan2(ny, nx) * (180 / Math.PI)) + 360) % 360;

  if (dist < 0.25) {
    const idx8 = Math.round(deg / 45) % 8;
    return RING_1_KEYS[idx8];
  }

  const idx16 = Math.round(deg / 22.5) % 16;
  if (dist < 0.50) return RING_2_KEYS[idx16];
  if (dist < 0.76) return RING_3_KEYS[idx16];
  return RING_4_KEYS[idx16];
}

/** Graceful core 2-ring fallback while Wave 2 intermediate frames are still decoding */
function resolveCoreFallback(nx: number, ny: number): PortraitFrameKey {
  const dist = Math.hypot(nx, ny);
  if (dist < 0.13) return 'rest';
  const deg = ((Math.atan2(ny, nx) * (180 / Math.PI)) + 360) % 360;
  const idx8 = Math.round(deg / 45) % 8;
  return dist < 0.48 ? CORE_MID_8[idx8] : CORE_OUTER_8[idx8];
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
  const [blinkFrame, setBlinkFrame] = useState<'half_blink' | 'closed' | null>(null);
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
  const blinkFrameRef = useRef<'half_blink' | 'closed' | null>(null);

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
          const sc =
            frameKey === 'ouch' ||
            frameKey === 'ouch_squint' ||
            frameKey === 'ouch_left' ||
            frameKey === 'ouch_right'
              ? '1.03'
              : frameKey === 'ouch_3' ||
                  frameKey === 'mid_ouch' ||
                  frameKey === 'shocked' ||
                  frameKey === 'shock_3'
                ? '1.022'
                : frameKey === 'smile' ||
                    frameKey === 'wink' ||
                    frameKey === 'shock_upleft' ||
                    frameKey === 'shock_upright'
                  ? '1.014'
                  : frameKey === 'soft_smile' ||
                      frameKey === 'smile_3' ||
                      frameKey === 'half_wink' ||
                      frameKey === 'mid_shocked' ||
                      frameKey === 'ouch_1' ||
                      frameKey === 'shock_1'
                    ? '1.008'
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

  useEffect(() => {
    overrideRef.current = overrideExpression;
    const nextKey = overrideExpression ?? blinkFrameRef.current ?? gazeFrameRef.current;
    paintFrameDirect(nextKey);
  }, [overrideExpression, paintFrameDirect]);

  useEffect(() => {
    blinkFrameRef.current = blinkFrame;
    const nextKey = overrideRef.current ?? blinkFrame ?? gazeFrameRef.current;
    paintFrameDirect(nextKey);
  }, [blinkFrame, paintFrameDirect]);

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

    // Wave 1: Core poses + multi-stage reactions right after initial paint
    const wave1Timer = window.setTimeout(() => {
      preloadKeys(WAVE_1_FRAMES);
    }, 120);

    // Wave 2: All extra 4-ring x 16-compass video-smooth intermediate frames
    const wave2Keys = (Object.keys(PORTRAIT_FRAMES) as PortraitFrameKey[]).filter(
      (k) => k !== 'rest' && !WAVE_1_FRAMES.includes(k)
    );
    const wave2Timer = window.setTimeout(() => {
      preloadKeys(wave2Keys);
    }, 520);

    preloadedImgsRef.current = retained;

    const soundPreloadTimer = window.setTimeout(() => {
      preloadPortraitSounds();
    }, 1200);

    return () => {
      cancelled = true;
      window.clearTimeout(wave1Timer);
      window.clearTimeout(wave2Timer);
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

  // Natural 3-phase video-smooth idle blinking (open -> half_blink -> closed -> half_blink -> open)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let waitId: number;
    let phase1Id: number;
    let phase2Id: number;
    let phase3Id: number;

    const scheduleBlink = (customWaitMs?: number) => {
      const waitMs = customWaitMs ?? 3400 + Math.random() * 2800;
      waitId = window.setTimeout(() => {
        const nearCenter = Math.hypot(currentRef.current.nx, currentRef.current.ny) < 0.25;
        if (
          nearCenter &&
          !overrideRef.current &&
          !isPullingRef.current &&
          !isSpringingRef.current &&
          !document.hidden
        ) {
          setBlinkFrame('half_blink');
          phase1Id = window.setTimeout(() => {
            setBlinkFrame('closed');
            phase2Id = window.setTimeout(() => {
              setBlinkFrame('half_blink');
              phase3Id = window.setTimeout(() => {
                setBlinkFrame(null);
                scheduleBlink();
              }, 48);
            }, 92);
          }, 42);
        } else {
          // If looking off-center or busy reacting, check again soon so blinks stay seamlessly aligned
          scheduleBlink(900);
        }
      }, waitMs);
    };

    scheduleBlink();
    return () => {
      window.clearTimeout(waitId);
      window.clearTimeout(phase1Id);
      window.clearTimeout(phase2Id);
      window.clearTimeout(phase3Id);
    };
  }, []);

  // Theme-Synced Emotional Reactions + Real Vocal SFX (with smooth multi-frame video arcs!)
  useEffect(() => {
    if (!themeTransitionDirection) return;

    clearScheduledTimers();
    stopRubberSpring();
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
      // Silky cinema-grade follow easing so quick mouse sweeps step smoothly through EVERY intermediate ring & 22.5° angle!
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
        tiltRef.current.style.transformOrigin = '50% 50%';
        tiltRef.current.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      }

      if (lightSpotRef.current) {
        const lx = 50 + cur.nx * 36;
        const ly = 45 + cur.ny * 36;
        lightSpotRef.current.style.background = `radial-gradient(circle at ${lx.toFixed(1)}% ${ly.toFixed(1)}%, rgba(99, 102, 241, 0.22) 0%, rgba(56, 189, 248, 0.1) 36%, transparent 70%)`;
      }

      if (!overrideRef.current && !blinkFrameRef.current) {
        const dist = Math.hypot(cur.nx, cur.ny);
        let next: PortraitFrameKey;
        if (isHoveredRef.current && dist < 0.08) {
          next = decodedFramesRef.current.has('smile') ? 'smile' : 'rest';
        } else if (isHoveredRef.current && dist < 0.14) {
          next = decodedFramesRef.current.has('smile_3') ? 'smile_3' : 'smile';
        } else if (isHoveredRef.current && dist < 0.20) {
          next = decodedFramesRef.current.has('soft_smile') ? 'soft_smile' : 'rest';
        } else if (isHoveredRef.current && dist < 0.27) {
          if (Math.abs(cur.nx) > Math.abs(cur.ny) * 1.15) {
            const sideSmile: PortraitFrameKey = cur.nx < 0 ? 'smile_left' : 'smile_right';
            next = decodedFramesRef.current.has(sideSmile) ? sideSmile : 'smile_1';
          } else {
            next = decodedFramesRef.current.has('smile_1') ? 'smile_1' : 'rest';
          }
        } else {
          const ideal = resolveFourRingGaze(cur.nx, cur.ny);
          if (decodedFramesRef.current.has(ideal)) {
            next = ideal;
          } else {
            const fallback = resolveCoreFallback(cur.nx, cur.ny);
            next = decodedFramesRef.current.has(fallback) ? fallback : 'rest';
          }
        }
        gazeFrameRef.current = next;
        paintFrameDirect(next);
      }

      if (!settled) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [paintFrameDirect]);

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
    const idealFollow = resolveFourRingGaze(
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
