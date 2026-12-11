'use client';

/**
 * Real Recorded Voice + Soft Rubber Foley Sound Engine for Ar-jay's Interactive Portrait & Hero Name.
 *
 * Uses Ar-jay's 4 authentic voice recordings (trimmed & loudness-normalized):
 * - ouch:    "Aray ko!"                (/audio/portrait/arjay-ouch.m4a)
 * - stretch: "Huy, wag mo 'ko hilahin!" (/audio/portrait/arjay-stretch.m4a)
 * - shock:   "Gagi, nakakatakot!"      (/audio/portrait/arjay-shock.m4a)
 * - fear:    "Hala, dilim!"            (/audio/portrait/arjay-fear.m4a)
 *
 * Layered cleanly with subtle Web Audio soft silicone squish & elastic rubber wobble-boing foley.
 * Respects the header Sound FX mute toggle and never overlaps voice clips.
 */

let sharedCtx: AudioContext | null = null;
let lastStretchSfxAt = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx) sharedCtx = new AudioCtx();
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

const VOICE_CLIPS = {
  ouch: '/audio/portrait/arjay-ouch.m4a',
  stretch: '/audio/portrait/arjay-stretch.m4a',
  shock: '/audio/portrait/arjay-shock.m4a',
  fear: '/audio/portrait/arjay-fear.m4a',
} as const;

type VoiceCategory = keyof typeof VOICE_CLIPS;

const audioCache = new Map<string, HTMLAudioElement>();
let activeVoiceAudio: HTMLAudioElement | null = null;

function getOrCreateAudio(src: string): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  let el = audioCache.get(src);
  if (!el) {
    el = new Audio(src);
    el.preload = 'auto';
    audioCache.set(src, el);
  }
  return el;
}

/** Preload Ar-jay's 4 lightweight voice recordings (~96KB total) after initial paint for 0ms reaction latency. */
export function preloadPortraitSounds(): void {
  if (typeof window === 'undefined') return;
  (Object.values(VOICE_CLIPS) as readonly string[]).forEach((src) => {
    const el = getOrCreateAudio(src);
    el?.load();
  });
}

function playVoiceClip(category: VoiceCategory, volume = 0.96): void {
  if (typeof window === 'undefined') return;
  try {
    const src = VOICE_CLIPS[category];

    if (activeVoiceAudio && !activeVoiceAudio.paused) {
      activeVoiceAudio.pause();
      activeVoiceAudio.currentTime = 0;
    }

    const audio = getOrCreateAudio(src);
    if (!audio) return;
    audio.currentTime = 0;
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.playbackRate = 1.0; // Always preserve Ar-jay's natural real voice pitch & timing
    activeVoiceAudio = audio;
    audio.play().catch(() => {});
  } catch {
    // Graceful no-op if browser blocks playback before first user gesture
  }
}

/** Soft silicone/rubber squish pop when poking or tapping the portrait (zero AI voice). */
function playSoftSquishFoley(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(210, now);
  osc.frequency.exponentialRampToValueAtTime(440, now + 0.055);
  osc.frequency.exponentialRampToValueAtTime(295, now + 0.13);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.085, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

/** Organic soft rubber-band wobble-boing when the stretched portrait snaps back to form. */
function playSoftRubberBoingFoley(intensity = 1): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const amp = Math.max(0.4, Math.min(1.2, intensity));

  const osc = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(135, now);
  osc.frequency.exponentialRampToValueAtTime(245, now + 0.085);
  osc.frequency.exponentialRampToValueAtTime(168, now + 0.22);
  osc.frequency.exponentialRampToValueAtTime(192, now + 0.34);
  osc.frequency.exponentialRampToValueAtTime(155, now + 0.52);

  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(16.5, now);
  lfo.frequency.exponentialRampToValueAtTime(9.5, now + 0.52);
  lfoGain.gain.setValueAtTime(40 * amp, now);
  lfoGain.gain.exponentialRampToValueAtTime(1.5, now + 0.52);

  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(860, now);
  filter.frequency.exponentialRampToValueAtTime(320, now + 0.54);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.11 * amp, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  lfo.start(now);
  osc.stop(now + 0.56);
  lfo.stop(now + 0.56);
}

/** Single click / gentle tap -> clean soft silicone squish pop (no AI voice). */
export function playPortraitPokeSmileSound(): void {
  playSoftSquishFoley();
}

/** Dragging/stretching rubber tension creak (subtle organic pitch rise while pulling). */
export function playPortraitStretchTick(tension01: number): void {
  const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (perfNow - lastStretchSfxAt < 115) return;
  lastStretchSfxAt = perfNow;

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const t = Math.max(0, Math.min(1, tension01));
  const baseFreq = 112 + t * 140;

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.22, now + 0.075);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(310 + t * 480, now);
  filter.Q.setValueAtTime(2.6, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.036 + t * 0.036, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.095);
}

/** Real voice cue once user pulls portrait into stretch ("Huy, wag mo 'ko hilahin!"). */
export function playPortraitStretchVoice(): void {
  playVoiceClip('stretch', 0.96);
}

/** Snap-back from stretch or double-poke -> soft rubber wobble-boing + real "Aray ko!". */
export function playPortraitSnapHurtSound(fromStretch = false, stretchIntensity = 1): void {
  if (fromStretch) {
    playSoftRubberBoingFoley(stretchIntensity);
  } else {
    playSoftRubberBoingFoley(0.55);
  }
  if (fromStretch && typeof window !== 'undefined') {
    window.setTimeout(() => {
      playVoiceClip('ouch', 0.98);
    }, 55);
  } else {
    playVoiceClip('ouch', 0.98);
  }
}

/** Startled real voice ("Gagi, nakakatakot!") when Light Mode lightning strikes! */
export function playPortraitStartleSound(): void {
  playVoiceClip('shock', 0.98);
}

/** Spooked real voice ("Hala, dilim!") when Dark Mode rolling smoke creeps in! */
export function playPortraitFearSound(): void {
  playVoiceClip('fear', 0.98);
}

/** Subtle futuristic holographic pulse when clicking the ARJAY hero wordmark. */
export function playNameHologramPulse(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(360, now);
  osc.frequency.exponentialRampToValueAtTime(780, now + 0.09);

  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(720, now);
  osc2.frequency.exponentialRampToValueAtTime(1180, now + 0.09);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.032, now + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

  osc.connect(gain);
  osc2.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc2.start(now);
  osc.stop(now + 0.15);
  osc2.stop(now + 0.15);
}
