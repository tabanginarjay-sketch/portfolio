'use client';

/**
 * Real Studio Audio Playback Engine for Theme Transitions
 * - Night -> Light: Authentic close lightning crack & rolling thunder (/audio/lightning-thunder.mp3)
 * - Light -> Night: Authentic silky billowing wind & dark smoke swoosh (/audio/dark-smoke-wind.mp3)
 *
 * Uses Web Audio API pre-decoded AudioBuffers for <1ms zero-latency sync with smooth gain envelopes
 * (no abrupt cutoff, no clipping), with instant HTMLAudioElement fallback if clicked before decode completes.
 */

const THUNDER_URL = '/audio/lightning-thunder.mp3';
const DARK_WIND_URL = '/audio/dark-wind.mp3?v=2';

let sharedCtx: AudioContext | null = null;
const rawArrayBuffers = new Map<string, Promise<ArrayBuffer | null>>();
const decodedBuffers = new Map<string, AudioBuffer>();
let activeStop: (() => void) | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedCtx) {
    try {
      sharedCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function fetchAudioBytes(url: string): Promise<ArrayBuffer | null> {
  const existing = rawArrayBuffers.get(url);
  if (existing) return existing;

  const p = fetch(url)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .catch(() => null);
  rawArrayBuffers.set(url, p);
  return p;
}

async function getDecodedBuffer(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
  const cached = decodedBuffers.get(url);
  if (cached) return cached;

  const bytes = await fetchAudioBytes(url);
  if (!bytes) return null;

  try {
    // Clone slice because decodeAudioData detaches the passed ArrayBuffer in Chromium/WebKit
    const decoded = await ctx.decodeAudioData(bytes.slice(0));
    decodedBuffers.set(url, decoded);
    return decoded;
  } catch {
    return null;
  }
}

/**
 * Quietly warms up both MP3s in browser cache + RAM after page idle
 * so clicking Light/Dark plays the real studio recording instantaneously (<1ms).
 */
export function preloadThemeSounds(): void {
  if (typeof window === 'undefined') return;
  const run = () => {
    void fetchAudioBytes(THUNDER_URL);
    void fetchAudioBytes(DARK_WIND_URL);
  };
  const g = globalThis as typeof globalThis & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof g.requestIdleCallback === 'function') {
    g.requestIdleCallback(run, { timeout: 2000 });
  } else {
    window.setTimeout(run, 600);
  }
}

interface PlaybackSpec {
  url: string;
  offsetSec: number;
  peakGain: number;
  fadeInSec: number;
  holdSec: number;
  fadeOutSec: number;
  lowpassHz?: number;
}

function playFallbackHtmlAudio(spec: PlaybackSpec): void {
  try {
    const audio = new Audio(spec.url);
    audio.volume = Math.min(1, spec.peakGain);
    audio.currentTime = spec.offsetSec;
    const totalMs = Math.round((spec.fadeInSec + spec.holdSec + spec.fadeOutSec) * 1000);
    const fadeStartMs = Math.round((spec.fadeInSec + spec.holdSec) * 1000);

    let fadeTimer: number | null = null;
    let stopTimer: number | null = null;

    const cleanup = () => {
      if (fadeTimer !== null) window.clearInterval(fadeTimer);
      if (stopTimer !== null) window.clearTimeout(stopTimer);
      audio.pause();
      audio.currentTime = 0;
    };

    activeStop = cleanup;
    void audio.play().catch(() => {});

    window.setTimeout(() => {
      const steps = 12;
      const stepMs = Math.max(25, Math.round((spec.fadeOutSec * 1000) / steps));
      let i = 0;
      fadeTimer = window.setInterval(() => {
        i += 1;
        audio.volume = Math.max(0, spec.peakGain * (1 - i / steps));
        if (i >= steps && fadeTimer !== null) {
          window.clearInterval(fadeTimer);
          fadeTimer = null;
        }
      }, stepMs);
    }, fadeStartMs);

    stopTimer = window.setTimeout(cleanup, totalMs + 120);
  } catch {
    // Gracefully ignore restricted audio playback
  }
}

function playStudioSample(spec: PlaybackSpec): void {
  if (activeStop) {
    try {
      activeStop();
    } catch {}
    activeStop = null;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    playFallbackHtmlAudio(spec);
    return;
  }

  const playBuffer = (buf: AudioBuffer) => {
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const gain = ctx.createGain();
      const availableDur = Math.max(0.2, buf.duration - spec.offsetSec);
      const totalDur = Math.min(availableDur, spec.fadeInSec + spec.holdSec + spec.fadeOutSec);
      const fadeOutStart = Math.max(spec.fadeInSec, totalDur - spec.fadeOutSec);

      if (spec.fadeInSec > 0.005) {
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(spec.peakGain, now + spec.fadeInSec);
      } else {
        gain.gain.setValueAtTime(spec.peakGain, now);
      }
      gain.gain.setValueAtTime(spec.peakGain, now + fadeOutStart);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

      if (spec.lowpassHz && spec.lowpassHz > 0) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(spec.lowpassHz, now);
        filter.Q.setValueAtTime(0.5, now);
        src.connect(filter);
        filter.connect(gain);
      } else {
        src.connect(gain);
      }
      gain.connect(ctx.destination);

      activeStop = () => {
        try {
          const t = ctx.currentTime;
          gain.gain.cancelScheduledValues(t);
          gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
          src.stop(t + 0.09);
        } catch {}
      };

      src.start(now, spec.offsetSec, totalDur + 0.05);
    } catch {
      playFallbackHtmlAudio(spec);
    }
  };

  // Fast path: already decoded in RAM (<1ms latency!)
  const cached = decodedBuffers.get(spec.url);
  if (cached) {
    playBuffer(cached);
    return;
  }

  // First click before decode finished: decode immediately (typically <25ms) or fall back to HTMLAudio
  let played = false;
  const fallbackTimer = window.setTimeout(() => {
    if (!played) {
      played = true;
      playFallbackHtmlAudio(spec);
    }
  }, 90);

  void getDecodedBuffer(ctx, spec.url).then((buf) => {
    window.clearTimeout(fallbackTimer);
    if (played) return;
    played = true;
    if (buf) playBuffer(buf);
    else playFallbackHtmlAudio(spec);
  });
}

/**
 * Night -> Light: Authentic close lightning crackle & natural rolling thunderclap
 * Starts crisp right on the branching lightning strike (0ms) and rolls out naturally across 2.75s.
 */
export function playThunderTransitionSound(): void {
  playStudioSample({
    url: THUNDER_URL,
    offsetSec: 0.02,
    peakGain: 0.72,
    fadeInSec: 0.004,
    holdSec: 1.65,
    fadeOutSec: 1.1,
  });
}

/**
 * Light -> Night: Subtle, warm airy breeze fade (/audio/dark-wind.mp3?v=2)
 * Soft low-passed sweep that gently accompanies the dark smoke without feeling loud or dramatic.
 */
export function playSmokeWindTransitionSound(): void {
  playStudioSample({
    url: DARK_WIND_URL,
    offsetSec: 0.04,
    peakGain: 0.32,
    fadeInSec: 0.14,
    holdSec: 0.65,
    fadeOutSec: 0.85,
    lowpassHz: 2400,
  });
}
