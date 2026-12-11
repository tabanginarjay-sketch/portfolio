'use client';

/**
 * Expressive Vocal + Soft Rubber Foley Sound Engine for Ar-jay's Interactive Portrait & Hero Name.
 *
 * Uses lightweight preloaded MP3 vocal reactions ("Ouch!", "Aray!", "Whoa! Oh!", "Whoa, hold on!",
 * "Oh... so dark!", "Hey!") paired with subtle organic Web Audio rubber-stretch / soft boing-wobble
 * foley. Automatically respects the header Sound FX mute toggle and never overlaps voice clips.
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

const VOICE_BANKS = {
  ouch: [
    '/audio/portrait/ouch-1.mp3',
    '/audio/portrait/ouch-2.mp3',
    '/audio/portrait/ouch-3.mp3',
  ],
  shock: ['/audio/portrait/shock-1.mp3', '/audio/portrait/shock-2.mp3'],
  fear: ['/audio/portrait/fear-1.mp3', '/audio/portrait/fear-2.mp3'],
  stretch: ['/audio/portrait/stretch-1.mp3', '/audio/portrait/stretch-2.mp3'],
  smile: ['/audio/portrait/smile-1.mp3', '/audio/portrait/smile-2.mp3'],
} as const;

type VoiceCategory = keyof typeof VOICE_BANKS;

const audioCache = new Map<string, HTMLAudioElement>();
const categoryCursor: Record<VoiceCategory, number> = {
  ouch: 0,
  shock: 0,
  fear: 0,
  stretch: 0,
  smile: 0,
};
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

/** Preload all lightweight vocal reaction MP3s (~150KB total) so reactions fire with zero latency. */
export function preloadPortraitSounds(): void {
  if (typeof window === 'undefined') return;
  (Object.values(VOICE_BANKS) as readonly (readonly string[])[]).forEach((list) => {
    list.forEach((src) => {
      const el = getOrCreateAudio(src);
      el?.load();
    });
  });
}

function playVoiceClip(category: VoiceCategory, volume = 0.82, playbackRate = 1.0): void {
  if (typeof window === 'undefined') return;
  try {
    const bank = VOICE_BANKS[category];
    const idx = categoryCursor[category] % bank.length;
    categoryCursor[category] = (idx + 1) % bank.length;
    const src = bank[idx];

    if (activeVoiceAudio && !activeVoiceAudio.paused) {
      activeVoiceAudio.pause();
      activeVoiceAudio.currentTime = 0;
    }

    const audio = getOrCreateAudio(src);
    if (!audio) return;
    audio.currentTime = 0;
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.playbackRate = playbackRate;
    activeVoiceAudio = audio;
    audio.play().catch(() => {});
  } catch {
    // Graceful no-op if autoplay policy blocks before first gesture
  }
}

/** Soft silicone/rubber squish pop when poking or tapping the portrait. */
function playSoftSquishFoley(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(195, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.055);
  osc.frequency.exponentialRampToValueAtTime(280, now + 0.13);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.075, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

/** Organic soft rubber-band wobble-boing when the stretched portrait snaps back to form! */
function playSoftRubberBoingFoley(intensity = 1): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const amp = Math.max(0.4, Math.min(1.2, intensity));

  // Warm elastic body wobble (low-mid sine with damped LFO pitch modulation = genuine rubber wobble!)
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

  // Soft rubber jiggle modulation (fades out as the rubber settles)
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(16.5, now);
  lfo.frequency.exponentialRampToValueAtTime(9.5, now + 0.52);
  lfoGain.gain.setValueAtTime(42 * amp, now);
  lfoGain.gain.exponentialRampToValueAtTime(1.5, now + 0.52);

  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(920, now);
  filter.frequency.exponentialRampToValueAtTime(340, now + 0.54);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.14 * amp, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  lfo.start(now);
  osc.stop(now + 0.58);
  lfo.stop(now + 0.58);
}

/** Single click / gentle poke -> warm friendly "Hey!" / "Haha, hey!" + soft rubber squish. */
export function playPortraitPokeSmileSound(): void {
  playSoftSquishFoley();
  playVoiceClip('smile', 0.78, 1.02);
}

/** Dragging/stretching rubber tension tick (subtle soft rubber creak that rises with stretch). */
export function playPortraitStretchTick(tension01: number): void {
  const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (perfNow - lastStretchSfxAt < 105) return;
  lastStretchSfxAt = perfNow;

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const t = Math.max(0, Math.min(1, tension01));
  const baseFreq = 110 + t * 145;

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.24, now + 0.075);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(320 + t * 520, now);
  filter.Q.setValueAtTime(2.6, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.042 + t * 0.042, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.095);
}

/** Vocal cue once user pulls portrait into deep stretch ("Whoa, hold on!" / "Wait, wait!"). */
export function playPortraitStretchVoice(): void {
  playVoiceClip('stretch', 0.82, 1.04);
}

/** Snap-back from stretch or double-poke ("Ouch!" / "Ouch! Easy!" / "Aray!" + soft rubber boing). */
export function playPortraitSnapHurtSound(fromStretch = false, stretchIntensity = 1): void {
  if (fromStretch) {
    playSoftRubberBoingFoley(stretchIntensity);
  } else {
    playSoftRubberBoingFoley(0.62);
  }
  // Slight 45ms offset when snapping from rubber stretch so the boing leads naturally into "Ouch!"
  if (fromStretch && typeof window !== 'undefined') {
    window.setTimeout(() => {
      playVoiceClip('ouch', 0.88, 1.03);
    }, 45);
  } else {
    playVoiceClip('ouch', 0.88, 1.03);
  }
}

/** Startled exclamation ("Whoa! Oh!" / "Oh! Whoa!") when Light Mode lightning strikes! */
export function playPortraitStartleSound(): void {
  playVoiceClip('shock', 0.9, 1.0);
}

/** Nervous spooked reaction ("Oh... so dark!" / "Oh... whoa!") when Dark Mode smoke creeps in! */
export function playPortraitFearSound(): void {
  playVoiceClip('fear', 0.85, 0.96);
}

/** Subtle futuristic holographic pulse when hovering/clicking the ARJAY hero wordmark. */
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
