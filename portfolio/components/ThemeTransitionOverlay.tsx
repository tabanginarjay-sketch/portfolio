'use client';

import React, { useEffect, useMemo, useRef } from 'react';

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
  tier: 0 | 1 | 2;
}

interface LightningGlow {
  x: number;
  y: number;
  radius: number;
  intensity: number;
}

interface SmokeWispLayer {
  src: string;
  style: React.CSSProperties;
}

const SMOKE_BASE_W = 320;
const SMOKE_BASE_H = 180;
const BLOOM_BITMAP_SIZE = 128;

const PREBAKED_SMOKE_HAZE = [
  '/images/smoke-vol-haze-1.webp?v=3',
  '/images/smoke-vol-haze-2.webp?v=3',
];
const PREBAKED_SMOKE_DETAIL = [
  '/images/smoke-vol-detail-1.webp?v=3',
  '/images/smoke-vol-detail-2.webp?v=3',
];
const PREBAKED_SMOKE_SPRITES = [
  ...PREBAKED_SMOKE_HAZE,
  ...PREBAKED_SMOKE_DETAIL,
];
const THEME_SWAP_ASSETS = [
  ...PREBAKED_SMOKE_SPRITES,
  '/images/arjay-logo.png',
  '/images/arjay-logo-dark.png',
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function gaussianRand(): number {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
}

function buildOrganicPath(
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

  const left = buildOrganicPath(x1, y1, px, py, displacement * 0.54, depth - 1);
  const right = buildOrganicPath(px, py, x2, y2, displacement * 0.54, depth - 1);
  return left.slice(0, -1).concat(right);
}

function buildAtmosphericTree(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  isMobile: boolean
): { branches: LightningBranch[]; glows: LightningGlow[] } {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const trunkPoints = buildOrganicPath(
    x1,
    y1,
    x2,
    y2,
    Math.min(dist * 0.2, 130),
    isMobile ? 5 : 6
  );

  const branches: LightningBranch[] = [{ points: trunkPoints, tier: 0 }];
  const glows: LightningGlow[] = [];
  const mainAngle = Math.atan2(y2 - y1, x2 - x1);

  for (const frac of [0.22, 0.5, 0.78]) {
    const pt = trunkPoints[Math.floor(trunkPoints.length * frac)];
    if (pt) {
      glows.push({
        x: pt.x,
        y: pt.y,
        radius: 260 + Math.random() * 170,
        intensity: frac === 0.5 ? 0.36 : 0.25,
      });
    }
  }

  const forkCount = (isMobile ? 4 : 5) + Math.floor(Math.random() * 2);
  for (let i = 0; i < forkCount; i++) {
    const frac = clamp01(0.14 + (i / forkCount) * 0.68 + (Math.random() - 0.5) * 0.06);
    const startPt = trunkPoints[Math.floor(trunkPoints.length * frac)];
    if (!startPt) continue;

    const side = i % 2 === 0 ? 1 : -1;
    const forkAngle = mainAngle + side * (0.32 + Math.random() * 0.46);
    const forkLen = dist * (0.22 + Math.random() * 0.25) * (1 - frac * 0.32);
    const fx = startPt.x + Math.cos(forkAngle) * forkLen;
    const fy = startPt.y + Math.sin(forkAngle) * forkLen;

    const forkPts = buildOrganicPath(
      startPt.x,
      startPt.y,
      fx,
      fy,
      Math.min(forkLen * 0.24, 58),
      isMobile ? 4 : 5
    );
    branches.push({ points: forkPts, tier: 1 });

    const subCount = !isMobile && Math.random() > 0.35 ? 2 : 1;
    for (let s = 0; s < subCount; s++) {
      const subFrac = clamp01(0.32 + s * 0.28 + Math.random() * 0.12);
      const subPt = forkPts[Math.floor(forkPts.length * subFrac)];
      if (!subPt) continue;

      const subSide = Math.random() > 0.5 ? 1 : -1;
      const subAngle = forkAngle + subSide * (0.34 + Math.random() * 0.48);
      const subLen = forkLen * (0.32 + Math.random() * 0.25);
      const subPts = buildOrganicPath(
        subPt.x,
        subPt.y,
        subPt.x + Math.cos(subAngle) * subLen,
        subPt.y + Math.sin(subAngle) * subLen,
        Math.min(subLen * 0.26, 24),
        isMobile ? 3 : 4
      );
      branches.push({ points: subPts, tier: 2 });
    }
  }

  return { branches, glows };
}

function paintLightningOnce(
  canvas: HTMLCanvasElement,
  W: number,
  H: number,
  branches: LightningBranch[],
  glows: LightningGlow[],
  includeRays: boolean,
  isMobile: boolean
) {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  canvas.width = W;
  canvas.height = H;
  ctx.clearRect(0, 0, W, H);

  if (glows.length > 0 || includeRays) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const g of glows) {
      const grad = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.radius);
      grad.addColorStop(0, `rgba(240, 249, 255, ${(g.intensity * 1.18).toFixed(3)})`);
      grad.addColorStop(0.38, `rgba(147, 197, 253, ${(g.intensity * 0.64).toFixed(3)})`);
      grad.addColorStop(0.7, `rgba(56, 189, 248, ${(g.intensity * 0.22).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(g.x - g.radius, g.y - g.radius, g.radius * 2, g.radius * 2);
    }

    if (includeRays) {
      ctx.translate(W * 0.5, H * 0.4);
      ctx.rotate(-0.22);
      const rayGrad = ctx.createLinearGradient(-W * 0.8, 0, W * 0.8, 0);
      rayGrad.addColorStop(0, 'rgba(224, 242, 254, 0)');
      rayGrad.addColorStop(0.22, 'rgba(224, 242, 254, 0.16)');
      rayGrad.addColorStop(0.35, 'rgba(224, 242, 254, 0)');
      rayGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.22)');
      rayGrad.addColorStop(0.7, 'rgba(224, 242, 254, 0)');
      rayGrad.addColorStop(0.84, 'rgba(186, 230, 253, 0.15)');
      rayGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
      ctx.fillStyle = rayGrad;
      ctx.fillRect(-W, -H, W * 2, H * 2);
    }
    ctx.restore();
  }

  const tierWidths = isMobile ? [2.6, 1.35, 0.7] : [3.2, 1.65, 0.8];
  const tierAlphas = [1.0, 0.88, 0.62];

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let tier = 0; tier < 3; tier++) {
    ctx.beginPath();
    let hasAny = false;
    for (let b = 0; b < branches.length; b++) {
      if (branches[b].tier !== tier) continue;
      const pts = branches[b].points;
      if (pts.length < 2) continue;
      hasAny = true;
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
    }
    if (!hasAny) continue;

    const w = tierWidths[tier];
    const a = tierAlphas[tier];

    // 4-pass electric storm bolt: deep cobalt-violet outer aura -> electric cyan corona -> ice sky -> pure incandescent white core
    // Guaranteed vivid contrast over BOTH midnight dark and atmospheric daylight!
    ctx.strokeStyle = `rgba(59, 130, 246, ${(a * 0.44).toFixed(3)})`;
    ctx.lineWidth = w * 8.4;
    ctx.stroke();

    ctx.strokeStyle = `rgba(56, 189, 248, ${(a * 0.68).toFixed(3)})`;
    ctx.lineWidth = w * 4.2;
    ctx.stroke();

    ctx.strokeStyle = `rgba(191, 219, 254, ${(a * 0.92).toFixed(3)})`;
    ctx.lineWidth = w * 2.1;
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, a * 1.15).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.75, w);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Paints a tiny 128x128 (64 KB) radial light bloom bitmap ONCE.
 * Unlike a CSS radial-gradient div, a bitmap canvas NEVER triggers Chromium
 * vector re-rasterization when scaled 14x+ on the GPU compositor thread!
 */
function paintBloomBitmapOnce(canvas: HTMLCanvasElement) {
  canvas.width = BLOOM_BITMAP_SIZE;
  canvas.height = BLOOM_BITMAP_SIZE;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;
  const c = BLOOM_BITMAP_SIZE * 0.5;
  const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
  // Cool electric sky-indigo daylight dawn wave (never harsh blinding flat white!)
  grad.addColorStop(0, 'rgba(232, 242, 255, 0.94)');
  grad.addColorStop(0.45, 'rgba(204, 222, 250, 0.84)');
  grad.addColorStop(0.76, 'rgba(165, 180, 252, 0.42)');
  grad.addColorStop(1, 'rgba(220, 229, 244, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, BLOOM_BITMAP_SIZE, BLOOM_BITMAP_SIZE);
}

/**
 * Paints delicate cyan & pale-ice ember motes ONCE onto a lightweight canvas
 * so they drift gently inside the dispersing dark smoke purely on the GPU!
 */
function paintSmokeEmbersOnce(canvas: HTMLCanvasElement, W: number, H: number, isMobile: boolean) {
  const scale = isMobile ? 0.42 : 0.55;
  const cw = Math.max(200, Math.round(W * scale));
  const ch = Math.max(280, Math.round(H * scale));
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;
  ctx.clearRect(0, 0, cw, ch);

  const count = isMobile ? 14 : 24;
  for (let i = 0; i < count; i++) {
    const x = Math.random() * cw;
    const y = Math.random() * ch;
    const r = (1.1 + Math.random() * 1.9) * scale;
    const isCyan = i % 3 !== 0;
    const rgb = isCyan ? '34, 211, 238' : '224, 242, 254';
    const alpha = 0.28 + Math.random() * 0.45;

    // Soft outer glow circle (zero shadowBlur)
    ctx.fillStyle = `rgba(${rgb}, ${(alpha * 0.28).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export default function ThemeTransitionOverlay({
  transition,
  onCommitTheme,
  onComplete,
}: ThemeTransitionOverlayProps) {
  const primaryBoltRef = useRef<HTMLCanvasElement | null>(null);
  const restrikeBoltRef = useRef<HTMLCanvasElement | null>(null);
  const bloomCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const embersCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const commitRef = useRef(onCommitTheme);
  const completeRef = useRef(onComplete);

  commitRef.current = onCommitTheme;
  completeRef.current = onComplete;

  // Warm up browser cache for pre-baked smoke sprites & light/dark portraits so theme switches have 0 decode stall
  useEffect(() => {
    THEME_SWAP_ASSETS.forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    });
  }, []);

  // Precompute fluid, continuous compositor-thread Light -> Night volumetric smoke layers
  const smokeLayers = useMemo<SmokeWispLayer[]>(() => {
    if (!transition || transition.direction !== 'to-dark' || typeof window === 'undefined') {
      return [];
    }
    const W = window.innerWidth;
    const H = window.innerHeight;
    const isMobile = W < 768;
    // Balanced 5 (mobile) / 6 (desktop) silky photographic layers -> lush coverage at locked 60fps!
    const hazeCount = 2;
    const detailCount = isMobile ? 3 : 4;
    const total = hazeCount + detailCount;
    const baseScale = Math.max(W, H);

    return Array.from({ length: total }, (_, i) => {
      const isHaze = i < hazeCount;
      const side = i % 4;
      const spanW = baseScale * (isHaze ? (isMobile ? 1.25 : 1.05) : (isMobile ? 1.02 : 0.86)) * (0.88 + Math.random() * 0.24);
      const spanH = spanW * (0.56 + Math.random() * 0.12);

      let startX = 0;
      let startY = 0;
      let midX = 0;
      let midY = 0;
      let endX = 0;
      let endY = 0;

      // Single continuous graceful flow inward + rising upward as the mist evaporates (NO harsh reversal!)
      if (side === 0) {
        startX = -spanW * 0.22;
        startY = H * (0.14 + Math.random() * 0.72);
        midX = W * (0.24 + Math.random() * 0.26);
        midY = startY - 18 + (Math.random() - 0.5) * 44;
        endX = midX + W * 0.2;
        endY = midY - 68;
      } else if (side === 1) {
        startX = W + spanW * 0.22;
        startY = H * (0.14 + Math.random() * 0.72);
        midX = W * (0.5 + Math.random() * 0.26);
        midY = startY - 18 + (Math.random() - 0.5) * 44;
        endX = midX - W * 0.2;
        endY = midY - 68;
      } else if (side === 2) {
        startX = W * (0.16 + Math.random() * 0.68);
        startY = -spanH * 0.26;
        midX = startX + (Math.random() - 0.5) * 70;
        midY = H * (0.28 + Math.random() * 0.22);
        endX = midX + (Math.random() - 0.5) * 60;
        endY = midY + H * 0.14;
      } else {
        startX = W * (0.16 + Math.random() * 0.68);
        startY = H + spanH * 0.26;
        midX = startX + (Math.random() - 0.5) * 70;
        midY = H * (0.5 + Math.random() * 0.24);
        endX = midX + (Math.random() - 0.5) * 60;
        endY = midY - H * 0.2;
      }

      const tx = spanW / SMOKE_BASE_W;
      const ty = spanH / SMOKE_BASE_H;
      const flipX = i % 2 === 0 ? 1 : -1;
      const flipY = i % 3 === 0 ? -1 : 1;
      const rot0 = (Math.random() - 0.5) * 28;
      const drift = (i % 2 === 0 ? 1 : -1) * (8 + Math.random() * 9);
      const alpha = (isHaze ? 0.82 + Math.random() * 0.14 : 0.78 + Math.random() * 0.18).toFixed(3);
      const delayMs = isHaze ? (i % 3) * 25 : 30 + (i % 4) * 35;
      const spriteList = isHaze ? PREBAKED_SMOKE_HAZE : PREBAKED_SMOKE_DETAIL;

      return {
        src: spriteList[i % spriteList.length],
        style: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: `${SMOKE_BASE_W}px`,
          height: `${SMOKE_BASE_H}px`,
          maxWidth: 'none',
          opacity: 0,
          '--sx': `${Math.round(startX - SMOKE_BASE_W * 0.5)}px`,
          '--sy': `${Math.round(startY - SMOKE_BASE_H * 0.5)}px`,
          '--mx': `${Math.round(midX - SMOKE_BASE_W * 0.5)}px`,
          '--my': `${Math.round(midY - SMOKE_BASE_H * 0.5)}px`,
          '--ex': `${Math.round(endX - SMOKE_BASE_W * 0.5)}px`,
          '--ey': `${Math.round(endY - SMOKE_BASE_H * 0.5)}px`,
          '--r0': `${rot0.toFixed(1)}deg`,
          '--r1': `${(rot0 + drift * 0.55).toFixed(1)}deg`,
          '--r2': `${(rot0 + drift).toFixed(1)}deg`,
          '--fx0': (flipX * tx * 0.94).toFixed(3),
          '--fy0': (flipY * ty * 0.94).toFixed(3),
          '--fx1': (flipX * tx * 1.1).toFixed(3),
          '--fy1': (flipY * ty * 1.1).toFixed(3),
          '--fx2': (flipX * tx * 1.24).toFixed(3),
          '--fy2': (flipY * ty * 1.24).toFixed(3),
          '--op': alpha,
          '--delay': `${delayMs}ms`,
        } as React.CSSProperties,
      };
    });
  }, [transition]);

  // Precompute CSS custom properties for pure compositor-thread radial expansion (Bloom for to-light, Eclipse for to-dark)
  const radialWaveStyle = useMemo<React.CSSProperties>(() => {
    if (!transition || typeof window === 'undefined') {
      return {};
    }
    const W = window.innerWidth;
    const H = window.innerHeight;
    const ox = Number.isFinite(transition.originX) ? transition.originX : W * 0.84;
    const oy = Number.isFinite(transition.originY) ? transition.originY : 40;
    const maxRadius = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) * 1.26;
    const maxScale = (maxRadius * 2) / BLOOM_BITMAP_SIZE;

    return {
      position: 'absolute',
      top: 0,
      left: 0,
      width: `${BLOOM_BITMAP_SIZE}px`,
      height: `${BLOOM_BITMAP_SIZE}px`,
      opacity: 0,
      '--bx': `${Math.round(ox - BLOOM_BITMAP_SIZE * 0.5)}px`,
      '--by': `${Math.round(oy - BLOOM_BITMAP_SIZE * 0.5)}px`,
      '--bscale-mid': (maxScale * 0.68).toFixed(2),
      '--bscale-max': maxScale.toFixed(2),
    } as React.CSSProperties;
  }, [transition]);

  // One-time synchronous canvas paints + pure timer commit/cleanup (ZERO per-frame JS rAF!)
  useEffect(() => {
    if (!transition) return;

    const W = window.innerWidth;
    const H = window.innerHeight;
    const isMobile = W < 768;

    if (transition.direction === 'to-light') {
      const ox = Number.isFinite(transition.originX) ? transition.originX : W * 0.84;
      const oy = Number.isFinite(transition.originY) ? transition.originY : 40;

      if (primaryBoltRef.current) {
        const leftTree = buildAtmosphericTree(
          W * (isMobile ? 0.14 : 0.2),
          -18,
          W * (isMobile ? 0.34 : 0.1),
          H * 0.88,
          isMobile
        );
        const rightTree = buildAtmosphericTree(
          ox,
          Math.max(-10, oy - 12),
          W * (isMobile ? 0.84 : 0.78),
          H * 0.9,
          isMobile
        );
        const upperArc = buildAtmosphericTree(
          ox,
          Math.max(8, oy),
          W * 0.22,
          H * 0.28,
          isMobile
        );
        paintLightningOnce(
          primaryBoltRef.current,
          W,
          H,
          [...rightTree.branches, ...leftTree.branches, ...upperArc.branches],
          [...rightTree.glows, ...leftTree.glows, ...upperArc.glows],
          true,
          isMobile
        );
      }

      if (restrikeBoltRef.current) {
        const restrikeTree = buildAtmosphericTree(
          W * 0.72,
          -15,
          W * 0.89,
          H * 0.74,
          isMobile
        );
        paintLightningOnce(restrikeBoltRef.current, W, H, restrikeTree.branches, [], false, isMobile);
      }

      if (bloomCanvasRef.current) {
        paintBloomBitmapOnce(bloomCanvasRef.current);
      }

      const commitTimer = window.setTimeout(() => commitRef.current('light'), 640);
      const doneTimer = window.setTimeout(() => completeRef.current(), 1440);
      return () => {
        window.clearTimeout(commitTimer);
        window.clearTimeout(doneTimer);
      };
    }

    // Light -> Night: paint delicate cyan ember motes ONCE, then pure compositor-thread opacity/transform CSS animations (0 scale overdraw!)
    if (embersCanvasRef.current) {
      paintSmokeEmbersOnce(embersCanvasRef.current, W, H, isMobile);
    }

    // Commit dark tokens at 520ms AFTER the silky dark smoke billows visibly surge across Light Mode!
    const commitTimer = window.setTimeout(() => commitRef.current('dark'), 520);
    const doneTimer = window.setTimeout(() => completeRef.current(), 1500);
    return () => {
      window.clearTimeout(commitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [transition]);

  if (!transition) return null;

  return (
    <div
      key={transition.id}
      aria-hidden="true"
      data-theme-transition={transition.direction}
      className="theme-bg-fx-layer pointer-events-none fixed inset-0 z-[12] overflow-hidden select-none"
    >
      {transition.direction === 'to-light' ? (
        <>
          {/* Expanding daylight dawn bloom underneath so electric bolts crackle vividly OVER the brightening sky! */}
          <canvas
            ref={bloomCanvasRef}
            style={radialWaveStyle}
            className="theme-bloom-canvas block"
          />
          <canvas
            ref={primaryBoltRef}
            className="theme-bolt-primary absolute inset-0 block h-full w-full"
          />
          <canvas
            ref={restrikeBoltRef}
            className="theme-bolt-restrike absolute inset-0 block h-full w-full"
          />
        </>
      ) : (
        <>
          {/* Zero-overdraw 100vw GPU opacity-only velvety midnight veil (no 20x scale rasterization on mobile!) */}
          <div
            style={{
              background:
                'radial-gradient(ellipse 90% 84% at 50% 45%, rgba(6, 9, 16, 0.94) 0%, rgba(2, 4, 10, 0.98) 100%)',
            }}
            className="theme-smoke-haze absolute inset-0"
          />
          {/* True photographic silky volumetric smoke billows & curling gossamer wisps */}
          {smokeLayers.map((layer, idx) => (
            <img
              key={`${transition.id}-${idx}`}
              src={layer.src}
              alt=""
              width={SMOKE_BASE_W}
              height={SMOKE_BASE_H}
              decoding="async"
              style={layer.style}
              className="theme-smoke-wisp"
            />
          ))}
          {/* Subtle cyan micro-embers drifting gently inside the dispersing night smoke */}
          <canvas
            ref={embersCanvasRef}
            className="theme-smoke-embers absolute inset-0 block h-full w-full"
          />
        </>
      )}
    </div>
  );
}
