'use client';

export type PerfTier = 'high' | 'medium' | 'low';

export interface PerfProfile {
  tier: PerfTier;
  /** Minimum ms between CyberAtmosphere frames. 0 = native monitor refresh rate (60/120/144Hz+) */
  cyberFrameIntervalMs: number;
  /** Minimum ms between SmokeAtmosphere frames */
  smokeFrameIntervalMs: number;
  /** Canvas resolution multiplier relative to CSS pixels */
  canvasScale: number;
  /** Number of active drifting/twinkling background stars */
  starCount: number;
  /** Meteorite / shooting star spawn timing & richness */
  meteorMinDelayMs: number;
  meteorMaxDelayMs: number;
  maxMeteors: number;
  meteorSparks: boolean;
  /** Number of Hero smoke ribbons to composite */
  smokeRibbons: number;
}

type TierListener = (tier: PerfTier) => void;

const TIER_ORDER: PerfTier[] = ['low', 'medium', 'high'];

let initialized = false;
let currentTier: PerfTier = 'medium';
let maxAllowedTier: PerfTier = 'high';
const listeners = new Set<TierListener>();

// Sliding window telemetry for zero-overhead closed-loop FPS adaptation
let windowStart = 0;
let windowFrames = 0;
let windowTotalDt = 0;
let windowLongFrames = 0;
let consecutiveSlowWindows = 0;
let consecutiveFastWindows = 0;

function applyTierToDom(tier: PerfTier) {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.perfTier = tier;
  }
}

export function detectHardwareTiers(): { initial: PerfTier; max: PerfTier } {
  if (typeof window === 'undefined') {
    return { initial: 'medium', max: 'high' };
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    return { initial: 'low', max: 'low' };
  }

  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 4;
  const memory = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 4;
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  const isSmallScreen = window.innerWidth < 768;

  if (!isCoarse && !isSmallScreen) {
    // Desktop / laptop: unlock native refresh rate & full visuals on >=4 cores / >=4GB RAM
    if (cores >= 4 && memory >= 4) {
      return { initial: 'high', max: 'high' };
    }
    return { initial: 'medium', max: 'medium' };
  }

  // Mobile / tablet: start balanced, allow auto-upgrade on flagship 120Hz phones, auto-downgrade on slow ones
  if (cores >= 6 && memory >= 6) {
    return { initial: 'medium', max: 'high' };
  }
  if (cores >= 4 && memory >= 4) {
    return { initial: 'medium', max: 'medium' };
  }
  return { initial: 'low', max: 'medium' };
}

export function getPerfTier(): PerfTier {
  if (!initialized && typeof window !== 'undefined') {
    initialized = true;
    const hw = detectHardwareTiers();
    currentTier = hw.initial;
    maxAllowedTier = hw.max;
    applyTierToDom(currentTier);
  }
  return currentTier;
}

function setPerfTier(next: PerfTier) {
  if (next === currentTier) return;
  currentTier = next;
  applyTierToDom(next);
  listeners.forEach((cb) => cb(next));
}

export function subscribePerfTier(listener: TierListener): () => void {
  getPerfTier();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Call once per rAF tick from the primary background loop with the real frame delta (ms).
 * Automatically downgrades quality if the device drops frames, and smoothly upgrades back up
 * when sustained smooth headroom is detected — keeping every device lag-free automatically.
 */
export function reportFrameSample(now: number, dtMs: number) {
  if (!initialized) getPerfTier();
  // Ignore tab-switch spikes or tiny synthetic samples
  if (dtMs <= 1 || dtMs > 250) {
    windowStart = now;
    windowFrames = 0;
    windowTotalDt = 0;
    windowLongFrames = 0;
    return;
  }

  if (windowStart === 0) windowStart = now;
  windowFrames += 1;
  windowTotalDt += dtMs;
  if (dtMs > 42) windowLongFrames += 1;

  // Evaluate once every ~950ms (minimum 12 frames)
  if (now - windowStart < 950 || windowFrames < 12) return;

  const avgDt = windowTotalDt / windowFrames;
  const longRatio = windowLongFrames / windowFrames;
  const idx = TIER_ORDER.indexOf(currentTier);
  const maxIdx = TIER_ORDER.indexOf(maxAllowedTier);

  // Lag detected (< ~36 FPS average OR >=12% frames >42ms)
  if (avgDt > 27.5 || longRatio >= 0.12 || windowLongFrames >= 3) {
    consecutiveSlowWindows += 1;
    consecutiveFastWindows = 0;
    if (consecutiveSlowWindows >= 2 && idx > 0) {
      consecutiveSlowWindows = 0;
      setPerfTier(TIER_ORDER[idx - 1]);
    }
  } else if (avgDt < 18.8 && windowLongFrames === 0) {
    // Silky smooth headroom (> ~53 FPS with 0 stutter)
    consecutiveFastWindows += 1;
    consecutiveSlowWindows = 0;
    if (consecutiveFastWindows >= 4 && idx < maxIdx) {
      consecutiveFastWindows = 0;
      setPerfTier(TIER_ORDER[idx + 1]);
    }
  } else {
    consecutiveSlowWindows = 0;
    consecutiveFastWindows = 0;
  }

  windowStart = now;
  windowFrames = 0;
  windowTotalDt = 0;
  windowLongFrames = 0;
}

export function getPerfProfile(tier: PerfTier, isMobile: boolean): PerfProfile {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

  if (tier === 'high') {
    return {
      tier,
      cyberFrameIntervalMs: 28, // ~36fps smooth cosmic drift (leaves full 60fps headroom for portrait & scroll)
      smokeFrameIntervalMs: 42, // ~24fps silky slow mist (60% less GPU fill-rate!)
      canvasScale: isMobile ? 0.58 : Math.min(dpr, 1.0),
      starCount: isMobile ? 16 : 30,
      meteorMinDelayMs: isMobile ? 3200 : 2400,
      meteorMaxDelayMs: isMobile ? 5200 : 4200,
      maxMeteors: isMobile ? 1 : 2,
      meteorSparks: !isMobile,
      smokeRibbons: isMobile ? 3 : 5,
    };
  }

  if (tier === 'medium') {
    return {
      tier,
      cyberFrameIntervalMs: 36, // ~28fps battery-friendly drift
      smokeFrameIntervalMs: 56, // ~18fps gentle mist
      canvasScale: isMobile ? 0.5 : 0.78,
      starCount: isMobile ? 14 : 22,
      meteorMinDelayMs: 3600,
      meteorMaxDelayMs: 5800,
      maxMeteors: 1,
      meteorSparks: false,
      smokeRibbons: isMobile ? 2 : 4,
    };
  }

  // 'low' tier: guaranteed fluid zero-lag experience on older phones or heavy load
  return {
    tier,
    cyberFrameIntervalMs: 48, // ~20fps ultra-light cadence
    smokeFrameIntervalMs: 78, // ~13fps minimal mist
    canvasScale: isMobile ? 0.44 : 0.62,
    starCount: isMobile ? 10 : 16,
    meteorMinDelayMs: 4800,
    meteorMaxDelayMs: 7500,
    maxMeteors: 1,
    meteorSparks: false,
    smokeRibbons: 2,
  };
}
