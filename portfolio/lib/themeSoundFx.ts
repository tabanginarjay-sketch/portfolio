'use client';

/**
 * Pure Web Audio API Cinematic Sound Engine for Theme Transitions
 * - Night -> Light: Electric arc crack + realistic rolling distant thunder (synced with branching lightning & restrike)
 * - Light -> Night: Silky nocturnal wind whoosh + soft atmospheric smoke swell + subtle cyan-ember harmonic shimmer
 * Zero external audio downloads, <1ms latency, automatically unlocked on user click gesture, clipped-safe via master compressor.
 */

let sharedCtx: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;
let cachedBrownBuffer: AudioBuffer | null = null;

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

function getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const durationSec = 2.0;
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

function getBrownNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedBrownBuffer && cachedBrownBuffer.sampleRate === ctx.sampleRate) {
    return cachedBrownBuffer;
  }
  const durationSec = 2.0;
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.045 * white) / 1.045;
      out[i] = Math.max(-1, Math.min(1, last * 3.1));
    }
  }
  cachedBrownBuffer = buffer;
  return buffer;
}

function createMasterBus(ctx: AudioContext): AudioNode {
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.knee.value = 18;
  comp.ratio.value = 6;
  comp.attack.value = 0.004;
  comp.release.value = 0.18;
  comp.connect(ctx.destination);
  return comp;
}

/**
 * Night -> Light: Crisp atmospheric lightning crack + deep rolling cinematic thunder
 * Synchronized with primary strike (0-180ms), restrike rumble (320ms), and light bloom fade (1.4s).
 */
export function playThunderTransitionSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const master = createMasterBus(ctx);
    const pinkBuf = getPinkNoiseBuffer(ctx);
    const brownBuf = getBrownNoiseBuffer(ctx);

    // 1. Crisp Electric Lightning Snap / Arc Crack (0ms -> 220ms)
    const crackSrc = ctx.createBufferSource();
    crackSrc.buffer = pinkBuf;
    const crackBand = ctx.createBiquadFilter();
    crackBand.type = 'bandpass';
    crackBand.Q.value = 1.9;
    crackBand.frequency.setValueAtTime(3400, now);
    crackBand.frequency.exponentialRampToValueAtTime(720, now + 0.22);

    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.0001, now);
    crackGain.gain.linearRampToValueAtTime(0.32, now + 0.012);
    crackGain.gain.exponentialRampToValueAtTime(0.07, now + 0.09);
    crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    crackSrc.connect(crackBand);
    crackBand.connect(crackGain);
    crackGain.connect(master);
    crackSrc.start(now);
    crackSrc.stop(now + 0.28);

    // Subtle high-voltage electrical arc shimmer
    const arcOsc = ctx.createOscillator();
    arcOsc.type = 'triangle';
    arcOsc.frequency.setValueAtTime(1480, now);
    arcOsc.frequency.exponentialRampToValueAtTime(390, now + 0.14);
    const arcGain = ctx.createGain();
    arcGain.gain.setValueAtTime(0.0001, now);
    arcGain.gain.linearRampToValueAtTime(0.045, now + 0.008);
    arcGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    arcOsc.connect(arcGain);
    arcGain.connect(master);
    arcOsc.start(now);
    arcOsc.stop(now + 0.16);

    // 2. Deep Sub-Bass Thunder Thump (40ms -> 1.15s)
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(94, now + 0.035);
    subOsc.frequency.exponentialRampToValueAtTime(33, now + 0.95);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now + 0.03);
    subGain.gain.linearRampToValueAtTime(0.28, now + 0.065);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.12);
    subOsc.connect(subGain);
    subGain.connect(master);
    subOsc.start(now + 0.03);
    subOsc.stop(now + 1.15);

    // 3. Organic Rolling Atmospheric Thunder Rumble with Secondary Restrike Swell (~320ms)
    const rumbleSrc = ctx.createBufferSource();
    rumbleSrc.buffer = brownBuf;
    const rumbleLP = ctx.createBiquadFilter();
    rumbleLP.type = 'lowpass';
    rumbleLP.Q.value = 0.85;
    rumbleLP.frequency.setValueAtTime(460, now + 0.03);
    rumbleLP.frequency.exponentialRampToValueAtTime(260, now + 0.28);
    rumbleLP.frequency.linearRampToValueAtTime(390, now + 0.36); // Secondary restrike surge
    rumbleLP.frequency.exponentialRampToValueAtTime(88, now + 1.48);

    const rumbleGain = ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.0001, now + 0.02);
    rumbleGain.gain.linearRampToValueAtTime(0.42, now + 0.085);
    rumbleGain.gain.linearRampToValueAtTime(0.24, now + 0.27);
    rumbleGain.gain.linearRampToValueAtTime(0.36, now + 0.36); // Restrike roll swell
    rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.52);

    rumbleSrc.connect(rumbleLP);
    rumbleLP.connect(rumbleGain);
    rumbleGain.connect(master);
    rumbleSrc.start(now + 0.02);
    rumbleSrc.stop(now + 1.56);
  } catch {
    // Gracefully ignore audio errors on restricted environments
  }
}

/**
 * Light -> Night: Silky nocturnal wind sweep + deep dark smoke breath + subtle cyan ember shimmer
 * Synchronized with smoke ingress (0-380ms), midnight veil commit (320ms), and graceful disperse (1.45s).
 */
export function playSmokeWindTransitionSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const master = createMasterBus(ctx);
    const pinkBuf = getPinkNoiseBuffer(ctx);
    const brownBuf = getBrownNoiseBuffer(ctx);

    // 1. Stereo-Sweeping Nocturnal Wind Streams (organic swirling air feel)
    const layers = [
      { pan: -0.32, f0: 220, fPeak: 640, fEnd: 165, q: 2.1, peakGain: 0.22, peakAt: 0.36 },
      { pan: 0.32, f0: 310, fPeak: 780, fEnd: 195, q: 1.65, peakGain: 0.17, peakAt: 0.44 },
    ];

    for (const cfg of layers) {
      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = cfg.q;
      bp.frequency.setValueAtTime(cfg.f0, now);
      bp.frequency.exponentialRampToValueAtTime(cfg.fPeak, now + cfg.peakAt);
      bp.frequency.exponentialRampToValueAtTime(cfg.fEnd, now + 1.45);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(cfg.peakGain, now + cfg.peakAt);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.92);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.48);

      src.connect(bp);
      bp.connect(gain);

      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(cfg.pan, now);
        panner.pan.linearRampToValueAtTime(-cfg.pan * 0.5, now + 1.35);
        gain.connect(panner);
        panner.connect(master);
      } else {
        gain.connect(master);
      }

      src.start(now, Math.random() * 0.35);
      src.stop(now + 1.5);
    }

    // 2. Velvety Low Atmospheric Smoke Swell (gives soft cinema depth to the dark mist)
    const mistSrc = ctx.createBufferSource();
    mistSrc.buffer = brownBuf;
    const mistLP = ctx.createBiquadFilter();
    mistLP.type = 'lowpass';
    mistLP.frequency.setValueAtTime(160, now);
    mistLP.frequency.linearRampToValueAtTime(215, now + 0.34);
    mistLP.frequency.exponentialRampToValueAtTime(72, now + 1.4);

    const mistGain = ctx.createGain();
    mistGain.gain.setValueAtTime(0.0001, now);
    mistGain.gain.linearRampToValueAtTime(0.24, now + 0.32);
    mistGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.42);

    mistSrc.connect(mistLP);
    mistLP.connect(mistGain);
    mistGain.connect(master);
    mistSrc.start(now);
    mistSrc.stop(now + 1.45);

    // 3. Whisper-Soft Ethereal Night Ember Shimmer (matches glowing cyan particles dispersing)
    const emberNotes = [587.33, 880.0]; // Soft D5 & A5 open fifth breath
    emberNotes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.24 + i * 0.08);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 1.28);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + 0.24 + i * 0.08);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.018 : 0.012, now + 0.52);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.32);

      osc.connect(g);
      g.connect(master);
      osc.start(now + 0.24 + i * 0.08);
      osc.stop(now + 1.36);
    });
  } catch {
    // Gracefully ignore audio errors on restricted environments
  }
}
