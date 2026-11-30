'use client';

import React, { useEffect, useRef } from 'react';

export interface ThemeTransitionRequest {
  id: number;
  direction: 'to-light' | 'to-dark';
  originX: number;
  originY: number;
}

interface ThemeTransitionOverlayProps {
  transition: ThemeTransitionRequest | null;
  onCommitTheme: (targetTheme: 'light' | 'dark') => void;
  onComplete: () => void;
}

interface Pt {
  x: number;
  y: number;
}

interface LightningBranch {
  points: Pt[];
  startWidth: number;
  endWidth: number;
  alpha: number;
  startFrac: number;
}

interface LightningIllumination {
  x: number;
  y: number;
  radius: number;
  intensity: number;
}

interface SmokeWisp {
  spriteIdx: number;
  startX: number;
  startY: number;
  midX: number;
  midY: number;
  endX: number;
  endY: number;
  width: number;
  height: number;
  baseRot: number;
  rotDrift: number;
  waveAmp: number;
  waveFreq: number;
  phase: number;
  delay: number;
  alpha: number;
  flipX: number;
  flipY: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function gaussianRand(): number {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
}

/**
 * High-detail organic fractal path generator (6-level subdivision = 64 micro-segments).
 * Produces photographic, natural atmospheric lightning curvature.
 */
function buildOrganicLightningPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  displacement: number,
  depth: number
): Pt[] {
  if (depth <= 0) {
    return [
      { x: x1, y: y1 },
      { x: x2, y: y2 },
    ];
  }
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const offset = gaussianRand() * displacement;
  const px = mx + nx * offset;
  const py = my + ny * offset;

  const left = buildOrganicLightningPath(x1, y1, px, py, displacement * 0.54, depth - 1);
  const right = buildOrganicLightningPath(px, py, x2, y2, displacement * 0.54, depth - 1);
  return left.slice(0, -1).concat(right);
}

/**
 * Generates a realistic atmospheric lightning discharge tree with tapered trunk,
 * organic forked primary branches, hair-thin capillary veins, and sky-glow halos.
 */
function buildAtmosphericLightning(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  trunkWidth: number
): { branches: LightningBranch[]; glows: LightningIllumination[] } {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const trunkPoints = buildOrganicLightningPath(
    x1,
    y1,
    x2,
    y2,
    Math.min(dist * 0.2, 130),
    6
  );

  const branches: LightningBranch[] = [
    {
      points: trunkPoints,
      startWidth: trunkWidth,
      endWidth: Math.max(0.55, trunkWidth * 0.25),
      alpha: 1,
      startFrac: 0,
    },
  ];

  const glows: LightningIllumination[] = [];
  const mainAngle = Math.atan2(y2 - y1, x2 - x1);

  for (const frac of [0.18, 0.46, 0.74]) {
    const pt = trunkPoints[Math.floor(trunkPoints.length * frac)];
    if (pt) {
      glows.push({
        x: pt.x,
        y: pt.y,
        radius: 260 + Math.random() * 190,
        intensity: frac === 0.46 ? 0.34 : 0.24,
      });
    }
  }

  const primaryForkCount = 4 + Math.floor(Math.random() * 3);
  for (let i = 0; i < primaryForkCount; i++) {
    const frac = 0.14 + (i / primaryForkCount) * 0.68 + (Math.random() - 0.5) * 0.06;
    const clampedFrac = clamp01(frac);
    const startPt = trunkPoints[Math.floor(trunkPoints.length * clampedFrac)];
    if (!startPt) continue;

    const side = i % 2 === 0 ? 1 : -1;
    const forkAngle = mainAngle + side * (0.32 + Math.random() * 0.46);
    const forkLen = dist * (0.22 + Math.random() * 0.26) * (1 - clampedFrac * 0.35);
    const fx = startPt.x + Math.cos(forkAngle) * forkLen;
    const fy = startPt.y + Math.sin(forkAngle) * forkLen;

    const forkPts = buildOrganicLightningPath(
      startPt.x,
      startPt.y,
      fx,
      fy,
      Math.min(forkLen * 0.24, 62),
      5
    );

    const w0 = Math.max(0.85, trunkWidth * (0.56 - clampedFrac * 0.14));
    branches.push({
      points: forkPts,
      startWidth: w0,
      endWidth: Math.max(0.28, w0 * 0.22),
      alpha: 0.78,
      startFrac: clampedFrac * 0.82,
    });

    const subCount = Math.random() > 0.35 ? 2 : 1;
    for (let s = 0; s < subCount; s++) {
      const subFrac = 0.32 + s * 0.28 + Math.random() * 0.12;
      const subPt = forkPts[Math.floor(forkPts.length * clamp01(subFrac))];
      if (!subPt) continue;

      const subSide = Math.random() > 0.5 ? 1 : -1;
      const subAngle = forkAngle + subSide * (0.34 + Math.random() * 0.48);
      const subLen = forkLen * (0.32 + Math.random() * 0.26);
      const subPts = buildOrganicLightningPath(
        subPt.x,
        subPt.y,
        subPt.x + Math.cos(subAngle) * subLen,
        subPt.y + Math.sin(subAngle) * subLen,
        Math.min(subLen * 0.26, 26),
        4
      );
      branches.push({
        points: subPts,
        startWidth: Math.max(0.45, w0 * 0.48),
        endWidth: 0.2,
        alpha: 0.48,
        startFrac: clamp01(clampedFrac * 0.82 + subFrac * 0.18),
      });
    }
  }

  return { branches, glows };
}

/**
 * Extracts silky, feather-soft, truly volumetric dark smoke sprites directly from the
 * real photographic smoke tendrils (smoke-tendril-1.png / smoke-tendril-2.png).
 *
 * Uses smooth higher-gamma luminance->alpha (pow(norm, 1.55)) with zero hard cutoff,
 * elliptical edge feathering, and one-time pre-baked volumetric softness (2px / 7px)
 * so every curling wisp has organic translucent folds and zero harsh ink edges.
 */
function buildSilkyDarkSmokeSprites(
  rawImages: HTMLImageElement[]
): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = [];

  const configs: Array<{ r: number; g: number; b: number; gamma: number; blurPx: number }> = [
    // Silky detailed curling charcoal tendrils
    { r: 15, g: 22, b: 36, gamma: 1.52, blurPx: 2.2 },
    // Lush soft volumetric mid-depth graphite haze
    { r: 28, g: 38, b: 54, gamma: 1.38, blurPx: 7.5 },
  ];

  for (const img of rawImages) {
    if (!img || !img.complete || img.naturalWidth === 0) continue;
    const sw = 460;
    const sh = Math.round((img.naturalHeight / img.naturalWidth) * sw) || 260;

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = sw;
    srcCanvas.height = sh;
    const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
    if (!srcCtx) continue;
    srcCtx.drawImage(img, 0, 0, sw, sh);
    const basePixels = srcCtx.getImageData(0, 0, sw, sh).data;

    for (const cfg of configs) {
      const rawOut = document.createElement('canvas');
      rawOut.width = sw;
      rawOut.height = sh;
      const rCtx = rawOut.getContext('2d');
      if (!rCtx) continue;

      const outImg = rCtx.createImageData(sw, sh);
      const dst = outImg.data;
      for (let i = 0; i < basePixels.length; i += 4) {
        const lum = Math.max(basePixels[i], basePixels[i + 1], basePixels[i + 2]);
        const norm = lum / 255;
        // Smooth S-feathered falloff: faint edges fade naturally to 0 with zero cliff artifacts
        const alpha = Math.min(255, Math.round(Math.pow(norm, cfg.gamma) * 230));
        dst[i] = cfg.r;
        dst[i + 1] = cfg.g;
        dst[i + 2] = cfg.b;
        dst[i + 3] = alpha;
      }
      rCtx.putImageData(outImg, 0, 0);

      // Apply one-time offscreen volumetric blur + elliptical soft feather mask (0 per-frame blur cost!)
      const pad = Math.ceil(cfg.blurPx * 2.5);
      const finalCanvas = document.createElement('canvas');
      finalCanvas.width = sw + pad * 2;
      finalCanvas.height = sh + pad * 2;
      const fCtx = finalCanvas.getContext('2d');
      if (!fCtx) continue;

      fCtx.save();
      fCtx.filter = `blur(${cfg.blurPx}px)`;
      fCtx.drawImage(rawOut, pad, pad);
      fCtx.restore();

      // Soft elliptical edge vignette mask so no canvas border ever appears
      fCtx.save();
      fCtx.globalCompositeOperation = 'destination-in';
      const cx = finalCanvas.width * 0.5;
      const cy = finalCanvas.height * 0.5;
      fCtx.translate(cx, cy);
      fCtx.scale(1, finalCanvas.height / finalCanvas.width);
      const maskGrad = fCtx.createRadialGradient(0, 0, cx * 0.25, 0, 0, cx * 0.96);
      maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
      maskGrad.addColorStop(0.68, 'rgba(0,0,0,0.88)');
      maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
      fCtx.fillStyle = maskGrad;
      fCtx.beginPath();
      fCtx.arc(0, 0, cx, 0, Math.PI * 2);
      fCtx.fill();
      fCtx.restore();

      sprites.push(finalCanvas);
    }
  }

  return sprites;
}

function createFallbackWispSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 400;
  c.height = 220;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.save();
  ctx.filter = 'blur(8px)';
  for (let i = 0; i < 10; i++) {
    const x = 55 + i * 30;
    const y = 110 + Math.sin(i * 0.7) * 34;
    const g = ctx.createRadialGradient(x, y, 4, x, y, 64);
    g.addColorStop(0, 'rgba(20, 28, 44, 0.34)');
    g.addColorStop(0.6, 'rgba(20, 28, 44, 0.12)');
    g.addColorStop(1, 'rgba(20, 28, 44, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 64, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return c;
}

export default function ThemeTransitionOverlay({
  transition,
  onCommitTheme,
  onComplete,
}: ThemeTransitionOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const commitRef = useRef(onCommitTheme);
  const completeRef = useRef(onComplete);
  const smokeSpritesRef = useRef<HTMLCanvasElement[]>([]);
  const rawTendrilsRef = useRef<HTMLImageElement[]>([]);

  commitRef.current = onCommitTheme;
  completeRef.current = onComplete;

  // Preload photographic smoke tendrils once and extract silky volumetric alpha sprites on load
  useEffect(() => {
    const img1 = new Image();
    const img2 = new Image();
    img1.decoding = 'async';
    img2.decoding = 'async';
    rawTendrilsRef.current = [img1, img2];

    const rebuild = () => {
      const built = buildSilkyDarkSmokeSprites(rawTendrilsRef.current);
      if (built.length > 0) {
        smokeSpritesRef.current = built;
      }
    };

    img1.onload = rebuild;
    img2.onload = rebuild;
    img1.src = '/images/smoke-tendril-1.png';
    img2.src = '/images/smoke-tendril-2.png';
  }, []);

  useEffect(() => {
    if (!transition) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      commitRef.current(transition.direction === 'to-light' ? 'light' : 'dark');
      completeRef.current();
      return;
    }

    const isMobile = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const originX = Number.isFinite(transition.originX) ? transition.originX : W * 0.84;
    const originY = Number.isFinite(transition.originY) ? transition.originY : 40;
    const maxRadius = Math.hypot(Math.max(originX, W - originX), Math.max(originY, H - originY)) * 1.16;

    let rafId = 0;
    let committed = false;
    let elapsedMs = 0;
    let lastTs: number | null = null;

    if (transition.direction === 'to-light') {
      // =====================================================================
      // EFFECT 1: NIGHT -> LIGHT — REALISTIC ATMOSPHERIC BRANCHING LIGHTNING
      // Strictly background-only (z-[12]), framing content & illuminating sky!
      // =====================================================================
      const DURATION = 1600;
      const COMMIT_AT = 0.46;

      // Primary photographic branching discharges framing left & right background sky
      const leftDischarge = buildAtmosphericLightning(
        W * (isMobile ? 0.14 : 0.2),
        -18,
        W * (isMobile ? 0.34 : 0.1),
        H * 0.88,
        isMobile ? 2.2 : 2.9
      );
      const rightDischarge = buildAtmosphericLightning(
        originX,
        Math.max(-10, originY - 12),
        W * (isMobile ? 0.84 : 0.78),
        H * 0.9,
        isMobile ? 2.4 : 3.1
      );
      const upperArc = buildAtmosphericLightning(
        originX,
        Math.max(8, originY),
        W * 0.22,
        H * 0.28,
        isMobile ? 1.7 : 2.1
      );
      const restrike = buildAtmosphericLightning(
        W * 0.72,
        -15,
        W * 0.89,
        H * 0.74,
        isMobile ? 1.7 : 2.2
      );

      const allPrimaryBranches: LightningBranch[] = [
        ...rightDischarge.branches,
        ...leftDischarge.branches,
        ...upperArc.branches,
      ];
      const allPrimaryGlows: LightningIllumination[] = [
        ...rightDischarge.glows,
        ...leftDischarge.glows,
        ...upperArc.glows,
      ];

      const drawTaperedBranches = (
        branches: LightningBranch[],
        intensity: number,
        leaderProgress: number
      ) => {
        if (intensity <= 0.01) return;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (const branch of branches) {
          const localProg = clamp01(
            (leaderProgress - branch.startFrac) / Math.max(0.18, 1 - branch.startFrac)
          );
          if (localProg <= 0.02) continue;

          const pts = branch.points;
          const visibleCount = Math.max(2, Math.floor(pts.length * localProg));
          const bAlpha = branch.alpha * intensity;

          const chunks = 4;
          for (let ch = 0; ch < chunks; ch++) {
            const sIdx = Math.floor((ch / chunks) * (visibleCount - 1));
            const eIdx = Math.min(
              visibleCount - 1,
              Math.ceil(((ch + 1) / chunks) * (visibleCount - 1))
            );
            if (eIdx <= sIdx) continue;

            const frac = ch / chunks;
            const w = branch.startWidth + (branch.endWidth - branch.startWidth) * frac;

            ctx.beginPath();
            ctx.moveTo(pts[sIdx].x, pts[sIdx].y);
            for (let i = sIdx + 1; i <= eIdx; i++) {
              ctx.lineTo(pts[i].x, pts[i].y);
            }

            // Pass 1: Diffused atmospheric sky-blue outer corona
            ctx.strokeStyle = `rgba(125, 211, 252, ${(bAlpha * 0.3).toFixed(3)})`;
            ctx.lineWidth = w * 5.8;
            ctx.stroke();

            // Pass 2: Soft ice-blue plasma mantle
            ctx.strokeStyle = `rgba(207, 240, 255, ${(bAlpha * 0.82).toFixed(3)})`;
            ctx.lineWidth = w * 2.2;
            ctx.stroke();

            // Pass 3: Incandescent pure white filament core
            ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, bAlpha * 1.15).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.6, w);
            ctx.stroke();
          }
        }

        ctx.restore();
      };

      const renderLightningFrame = (now: number) => {
        if (lastTs === null) {
          elapsedMs = 28;
        } else {
          const dt = Math.min(48, Math.max(0, now - lastTs));
          elapsedMs += dt;
        }
        lastTs = now;
        const rawT = clamp01(elapsedMs / DURATION);

        if (!committed && rawT >= COMMIT_AT) {
          committed = true;
          commitRef.current('light');
        }

        ctx.clearRect(0, 0, W, H);

        // 1. Atmospheric Cloud-Illumination Halos & Diffused Diagonal Light Rays (clearly visible t = 0.04 -> 0.56)
        const boltEnv =
          rawT < 0.07
            ? rawT / 0.07
            : rawT < 0.46
              ? 0.86 + 0.14 * Math.sin(rawT * 58)
              : rawT < 0.68
                ? 1 - (rawT - 0.46) / 0.22
                : 0;

        if (boltEnv > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          for (const g of allPrimaryGlows) {
            const rad = g.radius * (0.85 + 0.35 * easeOutCubic(rawT / 0.46));
            const grad = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, rad);
            grad.addColorStop(0, `rgba(240, 249, 255, ${(g.intensity * 1.18 * boltEnv).toFixed(3)})`);
            grad.addColorStop(0.38, `rgba(147, 197, 253, ${(g.intensity * 0.65 * boltEnv).toFixed(3)})`);
            grad.addColorStop(0.7, `rgba(56, 189, 248, ${(g.intensity * 0.22 * boltEnv).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(g.x - rad, g.y - rad, rad * 2, rad * 2);
          }

          // Diffused diagonal atmospheric light rays
          const rayAlpha = 0.2 * boltEnv;
          ctx.translate(W * 0.5, H * 0.4);
          ctx.rotate(-0.24 + rawT * 0.06);
          const rayGrad = ctx.createLinearGradient(-W * 0.8, 0, W * 0.8, 0);
          rayGrad.addColorStop(0, 'rgba(224, 242, 254, 0)');
          rayGrad.addColorStop(0.22, `rgba(224, 242, 254, ${(rayAlpha * 0.9).toFixed(3)})`);
          rayGrad.addColorStop(0.35, 'rgba(224, 242, 254, 0)');
          rayGrad.addColorStop(0.55, `rgba(255, 255, 255, ${(rayAlpha * 1.15).toFixed(3)})`);
          rayGrad.addColorStop(0.7, 'rgba(224, 242, 254, 0)');
          rayGrad.addColorStop(0.84, `rgba(186, 230, 253, ${(rayAlpha * 0.8).toFixed(3)})`);
          rayGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
          ctx.fillStyle = rayGrad;
          ctx.fillRect(-W, -H, W * 2, H * 2);
          ctx.restore();
        }

        // 2. Stepped Leader -> Primary Return Stroke Branching Lightning
        if (boltEnv > 0.01) {
          const leaderProgress = easeOutCubic(rawT / 0.14);
          drawTaperedBranches(allPrimaryBranches, boltEnv, leaderProgress);
        }

        // 3. Subtle Secondary Restrike Fork
        if (rawT >= 0.24 && rawT <= 0.6) {
          const rLocal = (rawT - 0.24) / 0.36;
          const rEnv = rLocal < 0.2 ? rLocal / 0.2 : 1 - (rLocal - 0.2) / 0.8;
          drawTaperedBranches(restrike.branches, clamp01(rEnv) * 0.8, easeOutCubic(rLocal * 2.8));
        }

        // 4. Cinematic Silver-White Background Light Expansion (starts AFTER lightning shines clearly!)
        if (rawT >= 0.34) {
          const expandT = easeInOutCubic((rawT - 0.34) / 0.34);
          const fadeOut = rawT > 0.68 ? 1 - easeOutCubic((rawT - 0.68) / 0.32) : 1;
          const rad = Math.max(40, maxRadius * (0.12 + expandT * 1.08));
          const alpha = 0.88 * easeOutCubic((rawT - 0.34) / 0.2) * clamp01(fadeOut);

          if (alpha > 0.005) {
            const expGrad = ctx.createRadialGradient(originX, originY, rad * 0.08, originX, originY, rad);
            expGrad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
            expGrad.addColorStop(0.5, `rgba(248, 250, 252, ${(alpha * 0.85).toFixed(3)})`);
            expGrad.addColorStop(0.8, `rgba(219, 234, 254, ${(alpha * 0.4).toFixed(3)})`);
            expGrad.addColorStop(1, 'rgba(248, 250, 252, 0)');
            ctx.fillStyle = expGrad;
            ctx.fillRect(0, 0, W, H);
          }
        }

        if (rawT < 1) {
          rafId = window.requestAnimationFrame(renderLightningFrame);
        } else {
          ctx.clearRect(0, 0, W, H);
          completeRef.current();
        }
      };

      rafId = window.requestAnimationFrame(renderLightningFrame);
    } else {
      // =====================================================================
      // EFFECT 2: LIGHT -> NIGHT — SILKY PHOTOGRAPHIC VOLUMETRIC DARK SMOKE
      // Strictly background-only (z-[12]), feather-soft real curling tendrils!
      // =====================================================================
      const DURATION = 1650;
      const COMMIT_AT = 0.28;

      if (smokeSpritesRef.current.length === 0) {
        const built = buildSilkyDarkSmokeSprites(rawTendrilsRef.current);
        smokeSpritesRef.current = built.length > 0 ? built : [createFallbackWispSprite()];
      }
      const sprites = smokeSpritesRef.current;

      // Fewer, larger, silky layered volumetric ribbons -> zero blotchy overlap, 100% ethereal curling smoke!
      const wispCount = isMobile ? 14 : 20;
      const baseScale = Math.max(W, H);

      const wisps: SmokeWisp[] = Array.from({ length: wispCount }, (_, i) => {
        const side = i % 4; // 0=left, 1=right, 2=top, 3=bottom
        const spanW = baseScale * (isMobile ? 0.88 : 0.72) * (0.82 + Math.random() * 0.44);
        const spanH = spanW * (0.54 + Math.random() * 0.2);

        let startX = 0;
        let startY = 0;
        let midX = 0;
        let midY = 0;
        let endX = 0;
        let endY = 0;

        if (side === 0) {
          startX = -spanW * 0.35;
          startY = H * (0.08 + Math.random() * 0.84);
          midX = W * (0.2 + Math.random() * 0.38);
          midY = startY + (Math.random() - 0.5) * 120;
          endX = midX + W * 0.26;
          endY = midY - 50 + (Math.random() - 0.5) * 80;
        } else if (side === 1) {
          startX = W + spanW * 0.35;
          startY = H * (0.08 + Math.random() * 0.84);
          midX = W * (0.42 + Math.random() * 0.38);
          midY = startY + (Math.random() - 0.5) * 120;
          endX = midX - W * 0.26;
          endY = midY - 50 + (Math.random() - 0.5) * 80;
        } else if (side === 2) {
          startX = W * (0.1 + Math.random() * 0.8);
          startY = -spanH * 0.42;
          midX = startX + (Math.random() - 0.5) * 140;
          midY = H * (0.18 + Math.random() * 0.34);
          endX = midX + (Math.random() - 0.5) * 160;
          endY = midY + H * 0.22;
        } else {
          startX = W * (0.1 + Math.random() * 0.8);
          startY = H + spanH * 0.42;
          midX = startX + (Math.random() - 0.5) * 140;
          midY = H * (0.48 + Math.random() * 0.34);
          endX = midX + (Math.random() - 0.5) * 160;
          endY = midY - H * 0.24;
        }

        return {
          spriteIdx: i % sprites.length,
          startX,
          startY,
          midX,
          midY,
          endX,
          endY,
          width: spanW,
          height: spanH,
          baseRot: (Math.random() - 0.5) * 0.55,
          rotDrift: (Math.random() - 0.5) * 0.2,
          waveAmp: 12 + Math.random() * 20,
          waveFreq: 2.6 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          delay: (i % 5) * 0.032,
          // Soft silky translucent layering (never opaque black blotches!)
          alpha: 0.28 + Math.random() * 0.22,
          flipX: i % 2 === 0 ? 1 : -1,
          flipY: i % 3 === 0 ? -1 : 1,
        };
      });

      const renderSmokeFrame = (now: number) => {
        if (lastTs === null) {
          elapsedMs = 28;
        } else {
          const dt = Math.min(48, Math.max(0, now - lastTs));
          elapsedMs += dt;
        }
        lastTs = now;
        const rawT = clamp01(elapsedMs / DURATION);

        if (!committed && rawT >= COMMIT_AT) {
          committed = true;
          commitRef.current('dark');
        }

        ctx.clearRect(0, 0, W, H);

        // 1. Soft atmospheric edge shadow gathering gently behind the curling smoke wisps
        const hazeEnv =
          rawT < 0.44
            ? easeInOutCubic(rawT / 0.44)
            : 1 - easeOutCubic((rawT - 0.44) / 0.56);

        if (hazeEnv > 0.008) {
          const edgeGrad = ctx.createRadialGradient(
            W * 0.5,
            H * 0.5,
            Math.max(0, maxRadius * (0.58 - hazeEnv * 0.38)),
            W * 0.5,
            H * 0.5,
            maxRadius
          );
          edgeGrad.addColorStop(0, `rgba(12, 16, 26, ${(hazeEnv * 0.16).toFixed(3)})`);
          edgeGrad.addColorStop(0.65, `rgba(10, 14, 22, ${(hazeEnv * 0.42).toFixed(3)})`);
          edgeGrad.addColorStop(1, `rgba(4, 6, 12, ${(hazeEnv * 0.68).toFixed(3)})`);
          ctx.fillStyle = edgeGrad;
          ctx.fillRect(0, 0, W, H);
        }

        // 2. Silky Feather-Soft Photographic Volumetric Dark Smoke Ribbons
        for (const w of wisps) {
          const sprite = sprites[w.spriteIdx];
          if (!sprite) continue;

          const localT = clamp01((rawT - w.delay) / Math.max(0.45, 1 - w.delay));
          if (localT <= 0.005) continue;

          let x: number;
          let y: number;
          let scale: number;
          let alpha: number;

          if (localT <= 0.5) {
            const p = easeOutCubic(localT / 0.5);
            x = w.startX + (w.midX - w.startX) * p;
            y = w.startY + (w.midY - w.startY) * p;
            scale = 0.9 + p * 0.22;
            alpha = w.alpha * easeOutCubic(p * 1.25);
          } else {
            const p = easeInOutCubic((localT - 0.5) / 0.5);
            x = w.midX + (w.endX - w.midX) * p;
            y = w.midY + (w.endY - w.midY) * p;
            scale = 1.12 + p * 0.28;
            alpha = w.alpha * (1 - p);
          }

          if (alpha <= 0.008) continue;

          const curlY = Math.sin(localT * w.waveFreq + w.phase) * w.waveAmp;
          const curlX = Math.cos(localT * (w.waveFreq * 0.7) + w.phase) * (w.waveAmp * 0.45);

          ctx.save();
          ctx.translate(x + curlX, y + curlY);
          ctx.rotate(w.baseRot + localT * w.rotDrift);
          ctx.scale(w.flipX * scale, w.flipY * scale);
          ctx.globalAlpha = clamp01(alpha);
          ctx.drawImage(sprite, -w.width / 2, -w.height / 2, w.width, w.height);
          ctx.restore();
        }

        if (rawT < 1) {
          rafId = window.requestAnimationFrame(renderSmokeFrame);
        } else {
          ctx.clearRect(0, 0, W, H);
          completeRef.current();
        }
      };

      rafId = window.requestAnimationFrame(renderSmokeFrame);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [transition]);

  if (!transition) return null;

  return (
    <div
      aria-hidden="true"
      data-theme-transition={transition.direction}
      className="theme-bg-fx-layer pointer-events-none fixed inset-0 z-[12] overflow-hidden select-none"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
