'use client';

/**
 * Lightweight Procedural Web Audio SFX Engine for Interactive Portrait Reactions
 * - Zero external audio files (0 KB network overhead, <1ms instant synthesis)
 * - Cleanly respects the header soundEnabled toggle
 * - Sounds:
 *   1. playPortraitPokeSmileSound()  -> subtle warm bubble-pop chime on click/tap
 *   2. playPortraitStretchSound(t)   -> rising elastic rubber-band stretch creak while dragging
 *   3. playPortraitSnapHurtSound()   -> elastic rubber-band twang + punchy ouch/bop on snap-back or double-poke
 *   4. playPortraitStartleSound()    -> crisp startled gasp-spark accent on Light Mode lightning
 *   5. playPortraitFearSound()       -> eerie trembling minor-third shiver on Dark Mode creeping smoke
 */

let sfxCtx: AudioContext | null = null;
let lastStretchSfxAt = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sfxCtx) {
    try {
      sfxCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sfxCtx.state === 'suspended') {
    sfxCtx.resume().catch(() => {});
  }
  return sfxCtx;
}

/** Single click / tap -> warm pleasant glass pop chime */
export function playPortraitPokeSmileSound(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Soft rising bubble-pop
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(390, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.075);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);

    // Delicate upper sparkle harmonic
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1040, now + 0.03);
    osc2.frequency.exponentialRampToValueAtTime(1320, now + 0.12);

    gain2.gain.setValueAtTime(0.0001, now + 0.03);
    gain2.gain.linearRampToValueAtTime(0.06, now + 0.045);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.03);
    osc2.stop(now + 0.17);
  } catch {}
}

/** Dragging / stretching ("nahihila") -> elastic rubber-band pitch climb (rate-limited) */
export function playPortraitStretchSound(tension01: number): void {
  const nowMs = performance.now();
  if (nowMs - lastStretchSfxAt < 105) return;
  lastStretchSfxAt = nowMs;

  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const t = Math.max(0, Math.min(1, tension01));
    const baseFreq = 165 + t * 320;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.16 + t * 0.12), now + 0.065);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(baseFreq * 2.1, now);
    filter.Q.setValueAtTime(3.2, now);

    const peak = 0.065 + t * 0.075;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  } catch {}
}

/** Elastic snap-back or double-poke ("nasaktan / ouch!") -> rubber twang + comedic wince bop */
export function playPortraitSnapHurtSound(fromStretch = false): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // 1. Snappy rubber-band TWANG (stronger when released from a drag stretch)
    if (fromStretch) {
      const twang = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const twangGain = ctx.createGain();

      twang.type = 'sawtooth';
      twang.frequency.setValueAtTime(520, now);
      twang.frequency.exponentialRampToValueAtTime(145, now + 0.15);

      lfo.frequency.setValueAtTime(42, now);
      lfoGain.gain.setValueAtTime(34, now);
      lfo.connect(lfoGain);
      lfoGain.connect(twang.frequency);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, now);

      twangGain.gain.setValueAtTime(0.0001, now);
      twangGain.gain.linearRampToValueAtTime(0.14, now + 0.012);
      twangGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

      twang.connect(lp);
      lp.connect(twangGain);
      twangGain.connect(ctx.destination);

      twang.start(now);
      lfo.start(now);
      twang.stop(now + 0.19);
      lfo.stop(now + 0.19);
    }

    // 2. Punchy comedic "bop / ouch" impact thud
    const hitOffset = fromStretch ? 0.045 : 0;
    const t0 = now + hitOffset;

    const bop = ctx.createOscillator();
    const bopGain = ctx.createGain();
    bop.type = 'sine';
    bop.frequency.setValueAtTime(240, t0);
    bop.frequency.exponentialRampToValueAtTime(78, t0 + 0.12);

    bopGain.gain.setValueAtTime(0.0001, t0);
    bopGain.gain.linearRampToValueAtTime(0.24, t0 + 0.01);
    bopGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15);

    bop.connect(bopGain);
    bopGain.connect(ctx.destination);
    bop.start(t0);
    bop.stop(t0 + 0.16);

    // 3. Subtle comical descending "oof" harmonic
    const oof = ctx.createOscillator();
    const oofGain = ctx.createGain();
    oof.type = 'triangle';
    oof.frequency.setValueAtTime(460, t0 + 0.015);
    oof.frequency.exponentialRampToValueAtTime(215, t0 + 0.16);

    oofGain.gain.setValueAtTime(0.0001, t0 + 0.015);
    oofGain.gain.linearRampToValueAtTime(0.11, t0 + 0.03);
    oofGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);

    oof.connect(oofGain);
    oofGain.connect(ctx.destination);
    oof.start(t0 + 0.015);
    oof.stop(t0 + 0.19);
  } catch {}
}

/** Light Mode lightning strike ("nagugulat!") -> crisp startled gasp-spark accent */
export function playPortraitStartleSound(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + 0.04;

    // Quick startled rising tonal intake
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.095);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.16);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  } catch {}
}

/** Dark Mode creeping smoke ("natatakot!") -> eerie trembling minor-third shiver */
export function playPortraitFearSound(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + 0.08;
    const freqs = [246.94, 293.66]; // Eerie B3 + D4 minor interval

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(11.5, now); // Nervous shiver vibrato
    lfoGain.gain.setValueAtTime(7.5, now);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.085, now + 0.22);
    master.gain.setValueAtTime(0.075, now + 0.65);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 1.12);
    master.connect(ctx.destination);

    lfo.connect(lfoGain);

    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 0.94, now + 1.05);
      lfoGain.connect(osc.frequency);
      osc.connect(master);
      osc.start(now);
      osc.stop(now + 1.15);
    });

    lfo.start(now);
    lfo.stop(now + 1.15);
  } catch {}
}
