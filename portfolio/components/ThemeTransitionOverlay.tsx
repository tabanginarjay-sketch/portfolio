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

interface Point {
  x: number;
  y: number;
}

interface BoltSegment {
  points: Point[];
  width: number;
  alpha: number;
}

interface EnergyParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  hue: 'cyan' | 'white' | 'coral';
  phase: number;
}

interface SmokeCloud {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  exitX: number;
  exitY: number;
  radius: number;
  rotation: number;
  rotSpeed: number;
  delay: number;
  spriteIndex: number;
  density: number;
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

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 4);
}

/**
 * Recursive midpoint-displacement fractal lightning path generator.
 * Produces organic jagged bolts and realistic forked secondary/tertiary branches.
 */
function buildFractalLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  displace: number,
  depth: number
): Point[] {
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
  const jitter = (Math.random() - 0.5) * displace;
  const px = mx + nx * jitter;
  const py = my + ny * jitter;

  const left = buildFractalLine(x1, y1, px, py, displace * 0.56, depth - 1);
  const right = buildFractalLine(px, py, x2, y2, displace * 0.56, depth - 1);
  return left.slice(0, -1).concat(right);
}

function generateLightningTree(
  originX: number,
  originY: number,
  targetX: number,
  targetY: number,
  mainWidth: number
): BoltSegment[] {
  const dist = Math.hypot(targetX - originX, targetY - originY);
  const mainPoints = buildFractalLine(
    originX,
    originY,
    targetX,
    targetY,
    Math.min(dist * 0.24, 150),
    5
  );

  const segments: BoltSegment[] = [{ points: mainPoints, width: mainWidth, alpha: 1 }];

  // Spawn realistic branching electrical forks along the main bolt
  const branchCount = 3 + Math.floor(Math.random() * 3);
  for (let b = 0; b < branchCount; b++) {
    const idx = Math.floor(mainPoints.length * (0.18 + Math.random() * 0.62));
    const start = mainPoints[idx];
    if (!start) continue;

    const baseAngle = Math.atan2(targetY - originY, targetX - originX);
    const forkAngle =
      baseAngle + (Math.random() > 0.5 ? 1 : -1) * (0.32 + Math.random() * 0.55);
    const forkLen = dist * (0.2 + Math.random() * 0.26);
    const endX = start.x + Math.cos(forkAngle) * forkLen;
    const endY = start.y + Math.sin(forkAngle) * forkLen;

    const forkPoints = buildFractalLine(
      start.x,
      start.y,
      endX,
      endY,
      Math.min(forkLen * 0.28, 70),
      4
    );
    segments.push({
      points: forkPoints,
      width: Math.max(1.1, mainWidth * 0.52),
      alpha: 0.78,
    });

    // Subtle tertiary micro-branch
    if (Math.random() > 0.35 && forkPoints.length > 4) {
      const subStart = forkPoints[Math.floor(forkPoints.length * 0.45)];
      const subAngle = forkAngle + (Math.random() > 0.5 ? 0.48 : -0.48);
      const subLen = forkLen * 0.45;
      const subPoints = buildFractalLine(
        subStart.x,
        subStart.y,
        subStart.x + Math.cos(subAngle) * subLen,
        subStart.y + Math.sin(subAngle) * subLen,
        24,
        3
      );
      segments.push({
        points: subPoints,
        width: Math.max(0.8, mainWidth * 0.3),
        alpha: 0.55,
      });
    }
  }

  return segments;
}

function createVolumetricSmokeSprites(
  tendril1: HTMLImageElement | null,
  tendril2: HTMLImageElement | null
): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = [];

  // Sprite 0: Rich multi-lobe volumetric obsidian smoke puff (works immediately without waiting for images)
  const size = 256;
  const puff = document.createElement('canvas');
  puff.width = size;
  puff.height = size;
  const pCtx = puff.getContext('2d');
  if (pCtx) {
    const lobes = [
      { x: 128, y: 128, r: 120, a: 0.88, c: '6, 9, 16' },
      { x: 96, y: 108, r: 84, a: 0.72, c: '12, 17, 29' },
      { x: 162, y: 118, r: 78, a: 0.68, c: '8, 12, 22' },
      { x: 122, y: 158, r: 86, a: 0.75, c: '4, 6, 12' },
      { x: 146, y: 92, r: 66, a: 0.42, c: '17, 28, 44' },
    ];
    for (const lobe of lobes) {
      const g = pCtx.createRadialGradient(lobe.x, lobe.y, lobe.r * 0.08, lobe.x, lobe.y, lobe.r);
      g.addColorStop(0, `rgba(${lobe.c}, ${lobe.a})`);
      g.addColorStop(0.52, `rgba(${lobe.c}, ${(lobe.a * 0.58).toFixed(3)})`);
      g.addColorStop(1, `rgba(${lobe.c}, 0)`);
      pCtx.fillStyle = g;
      pCtx.beginPath();
      pCtx.arc(lobe.x, lobe.y, lobe.r, 0, Math.PI * 2);
      pCtx.fill();
    }
    sprites.push(puff);
  }

  // Sprites 1 & 2: Dark obsidian-tinted versions of the existing SmokeAtmosphere tendrils
  const rawTendrils = [tendril1, tendril2];
  for (const img of rawTendrils) {
    if (!img || !img.complete || img.naturalWidth === 0) continue;
    const tc = document.createElement('canvas');
    tc.width = 320;
    tc.height = 200;
    const tCtx = tc.getContext('2d');
    if (!tCtx) continue;
    tCtx.drawImage(img, 0, 0, tc.width, tc.height);
    tCtx.globalCompositeOperation = 'source-in';
    const grad = tCtx.createLinearGradient(0, 0, tc.width, tc.height);
    grad.addColorStop(0, 'rgba(6, 9, 15, 0.96)');
    grad.addColorStop(0.5, 'rgba(13, 21, 34, 0.94)');
    grad.addColorStop(1, 'rgba(4, 6, 11, 0.96)');
    tCtx.fillStyle = grad;
    tCtx.fillRect(0, 0, tc.width, tc.height);
    sprites.push(tc);
  }

  return sprites;
}

export default function ThemeTransitionOverlay({
  transition,
  onCommitTheme,
  onComplete,
}: ThemeTransitionOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const commitRef = useRef(onCommitTheme);
  const completeRef = useRef(onComplete);
  const tendril1Ref = useRef<HTMLImageElement | null>(null);
  const tendril2Ref = useRef<HTMLImageElement | null>(null);

  commitRef.current = onCommitTheme;
  completeRef.current = onComplete;

  // Lightly preload smoke tendrils & alternate theme portrait/logo so theme switches never blink
  useEffect(() => {
    const i1 = new Image();
    const i2 = new Image();
    i1.decoding = 'async';
    i2.decoding = 'async';
    i1.src = '/images/smoke-tendril-1.png';
    i2.src = '/images/smoke-tendril-2.png';
    tendril1Ref.current = i1;
    tendril2Ref.current = i2;

    const preloadAssets = [
      '/images/arjay-portrait-hero-light.png',
      '/images/arjay-logo-dark.png',
      '/images/arjay-logo.png',
    ];
    for (const src of preloadAssets) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    }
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
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.15 : 1.5);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const originX = Number.isFinite(transition.originX) ? transition.originX : W * 0.82;
    const originY = Number.isFinite(transition.originY) ? transition.originY : 36;
    const maxRadius = Math.hypot(Math.max(originX, W - originX), Math.max(originY, H - originY)) * 1.14;

    let rafId = 0;
    let committed = false;
    const startTime = performance.now();

    if (transition.direction === 'to-light') {
      // =====================================================================
      // A. NIGHT MODE -> LIGHT MODE: LIGHTNING TRANSFORMATION (~1420ms)
      // =====================================================================
      const DURATION = 1420;
      const COMMIT_AT = 0.54;

      // Wave 1 & Wave 2 procedural branching lightning arcs
      const strikeWave1: BoltSegment[] = [
        ...generateLightningTree(originX, originY, W * 0.38, H * 0.72, 3.2),
        ...generateLightningTree(originX, originY, W * 0.14, H * 0.44, 2.5),
        ...generateLightningTree(W * 0.52, -12, W * 0.46, H * 0.88, 2.8),
      ];
      const strikeWave2: BoltSegment[] = [
        ...generateLightningTree(originX, originY, W * 0.5, H * 0.52, 3.8),
        ...generateLightningTree(W * 0.5, H * 0.52, W * 0.08, H * 0.92, 2.6),
        ...generateLightningTree(W * 0.5, H * 0.52, W * 0.92, H * 0.84, 2.5),
      ];

      // Cyan-white ionized energy particles
      const particleCount = isMobile ? 32 : 58;
      const particles: EnergyParticle[] = Array.from({ length: particleCount }, (_, i) => {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.4 + Math.random() * 4.4;
        const spawnNearOrigin = i < particleCount * 0.55;
        return {
          x: spawnNearOrigin ? originX + (Math.random() - 0.5) * 90 : Math.random() * W,
          y: spawnNearOrigin ? originY + (Math.random() - 0.5) * 90 : Math.random() * H,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          size: 1.3 + Math.random() * 2.5,
          alpha: 0.55 + Math.random() * 0.45,
          hue: i % 3 === 0 ? 'white' : 'cyan',
          phase: Math.random() * Math.PI * 2,
        };
      });

      const drawBoltSegments = (segments: BoltSegment[], intensity: number, revealFraction: number) => {
        if (intensity <= 0.01) return;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (const seg of segments) {
          const pts = seg.points;
          const count = Math.max(2, Math.floor(pts.length * clamp01(revealFraction)));
          const segAlpha = seg.alpha * intensity;

          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < count; i++) {
            ctx.lineTo(pts[i].x, pts[i].y);
          }

          // Pass 1: Outer cyan electric corona glow
          ctx.strokeStyle = `rgba(34, 211, 238, ${(segAlpha * 0.34).toFixed(3)})`;
          ctx.lineWidth = seg.width * 5.2;
          ctx.stroke();

          // Pass 2: Mid ice-cyan plasma channel
          ctx.strokeStyle = `rgba(165, 243, 252, ${(segAlpha * 0.85).toFixed(3)})`;
          ctx.lineWidth = seg.width * 2.1;
          ctx.stroke();

          // Pass 3: White-hot lightning filament core
          ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, segAlpha * 1.15).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.0, seg.width * 0.9);
          ctx.stroke();
        }
        ctx.restore();
      };

      const renderLightning = (now: number) => {
        const rawT = clamp01((now - startTime) / DURATION);

        if (!committed && rawT >= COMMIT_AT) {
          committed = true;
          commitRef.current('light');
        }

        ctx.clearRect(0, 0, W, H);

        // 1. Subtle initial screen dimming (0 -> 0.24) before light takes over
        if (rawT < 0.46) {
          const dimIn = easeOutCubic(rawT / 0.16);
          const dimOut = rawT > 0.28 ? 1 - (rawT - 0.28) / 0.18 : 1;
          const dimAlpha = 0.42 * dimIn * clamp01(dimOut);
          if (dimAlpha > 0.005) {
            ctx.fillStyle = `rgba(2, 6, 18, ${dimAlpha.toFixed(3)})`;
            ctx.fillRect(0, 0, W, H);
          }
        }

        // 2. Ambient electric cyan aura charging around origin before burst
        if (rawT < 0.56) {
          const charge = easeOutCubic(rawT / 0.34);
          const haloR = 140 + charge * 420;
          const haloGrad = ctx.createRadialGradient(originX, originY, 0, originX, originY, haloR);
          haloGrad.addColorStop(0, `rgba(236, 254, 255, ${(0.55 * charge).toFixed(3)})`);
          haloGrad.addColorStop(0.32, `rgba(34, 211, 238, ${(0.34 * charge).toFixed(3)})`);
          haloGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
          ctx.fillStyle = haloGrad;
          ctx.fillRect(0, 0, W, H);
        }

        // 3. Procedural Branching Lightning Strikes (Staggered Waves 1 & 2)
        if (rawT >= 0.12 && rawT <= 0.48) {
          const local1 = (rawT - 0.12) / 0.26;
          const flicker1 =
            local1 < 0.18
              ? local1 / 0.18
              : local1 < 0.45
                ? 0.72 + 0.28 * Math.sin(local1 * 55)
                : 1 - (local1 - 0.45) / 0.55;
          drawBoltSegments(strikeWave1, clamp01(flicker1), local1 * 3.8);
        }

        if (rawT >= 0.26 && rawT <= 0.62) {
          const local2 = (rawT - 0.26) / 0.34;
          const flicker2 =
            local2 < 0.15
              ? local2 / 0.15
              : local2 < 0.55
                ? 0.82 + 0.18 * Math.cos(local2 * 48)
                : 1 - (local2 - 0.55) / 0.45;
          drawBoltSegments(strikeWave2, clamp01(flicker2) * 1.08, local2 * 3.6);
        }

        // 4. Expanding Radiant Bright White Light Burst (t = 0.32 -> 0.62) & Smooth Dissolve (t = 0.62 -> 1.0)
        if (rawT >= 0.30) {
          if (rawT <= 0.62) {
            const burstT = easeInOutCubic((rawT - 0.30) / 0.25);
            const r = Math.max(12, maxRadius * burstT);

            // Radiant expanding energy shockwave ring + luminous white fill
            const burstGrad = ctx.createRadialGradient(originX, originY, r * 0.12, originX, originY, r);
            burstGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
            burstGrad.addColorStop(0.62, `rgba(248, 250, 252, ${(0.88 + 0.12 * burstT).toFixed(3)})`);
            burstGrad.addColorStop(0.84, `rgba(165, 243, 252, ${(0.82 * (1 - burstT * 0.35)).toFixed(3)})`);
            burstGrad.addColorStop(0.95, `rgba(34, 211, 238, ${(0.45 * (1 - burstT * 0.6)).toFixed(3)})`);
            burstGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
            ctx.fillStyle = burstGrad;
            ctx.fillRect(0, 0, W, H);

            // Hold seamless 100% opaque white coverage through commit beat (t = 0.48 -> 0.62)
            if (rawT >= 0.45) {
              const peakCover = easeOutCubic((rawT - 0.45) / 0.08);
              ctx.fillStyle = `rgba(248, 250, 252, ${peakCover.toFixed(3)})`;
              ctx.fillRect(0, 0, W, H);
            }
          } else {
            // Smooth luminous dissolve revealing the fully transformed Light Mode interface
            const fadeT = easeOutQuart((rawT - 0.62) / 0.38);
            const veilAlpha = 1 - fadeT;
            if (veilAlpha > 0.004) {
              ctx.fillStyle = `rgba(248, 250, 252, ${veilAlpha.toFixed(3)})`;
              ctx.fillRect(0, 0, W, H);

              // Subtle lingering cool cyan-white radial shimmer
              const afterGlow = ctx.createRadialGradient(
                W * 0.5,
                H * 0.35,
                0,
                W * 0.5,
                H * 0.35,
                maxRadius * 0.85
              );
              afterGlow.addColorStop(0, `rgba(255, 255, 255, ${(veilAlpha * 0.65).toFixed(3)})`);
              afterGlow.addColorStop(0.6, `rgba(186, 230, 253, ${(veilAlpha * 0.22).toFixed(3)})`);
              afterGlow.addColorStop(1, 'rgba(248, 250, 252, 0)');
              ctx.fillStyle = afterGlow;
              ctx.fillRect(0, 0, W, H);
            }
          }
        }

        // 5. Cyan-White Electrical Energy Particles & Trailing Embers
        const particleFade =
          rawT < 0.12 ? rawT / 0.12 : rawT > 0.64 ? 1 - (rawT - 0.64) / 0.36 : 1;
        if (particleFade > 0.01) {
          for (const p of particles) {
            // Accelerate outward on light burst
            const boost = rawT > 0.32 && rawT < 0.6 ? 1.07 : 0.985;
            p.vx *= boost;
            p.vy = p.vy * boost - (rawT > 0.58 ? 0.05 : 0);
            p.x += p.vx;
            p.y += p.vy;
            p.phase += 0.25;

            const twinkle = 0.6 + 0.4 * Math.sin(p.phase);
            const a = p.alpha * particleFade * twinkle;
            const col =
              p.hue === 'white'
                ? rawT > 0.6
                  ? `rgba(8, 145, 178, ${(a * 0.65).toFixed(3)})`
                  : `rgba(255, 255, 255, ${a.toFixed(3)})`
                : rawT > 0.6
                  ? `rgba(14, 116, 144, ${(a * 0.6).toFixed(3)})`
                  : `rgba(34, 211, 238, ${a.toFixed(3)})`;

            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();

            // Tiny electric spark streak behind fast particles during strike phase
            if (rawT < 0.56) {
              ctx.strokeStyle = col;
              ctx.lineWidth = Math.max(0.8, p.size * 0.55);
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p.x - p.vx * 3.2, p.y - p.vy * 3.2);
              ctx.stroke();
            }
          }
        }

        if (rawT < 1) {
          rafId = window.requestAnimationFrame(renderLightning);
        } else {
          ctx.clearRect(0, 0, W, H);
          completeRef.current();
        }
      };

      renderLightning(startTime);
    } else {
      // =====================================================================
      // B. LIGHT MODE -> NIGHT MODE: DARK VOLUMETRIC SMOKE TRANSFORMATION (~1520ms)
      // =====================================================================
      const DURATION = 1520;
      const COMMIT_AT = 0.52;

      const sprites = createVolumetricSmokeSprites(tendril1Ref.current, tendril2Ref.current);
      const cloudCount = isMobile ? 28 : 42;
      const baseDiag = Math.max(W, H);

      // Spawn volumetric dark smoke clouds around ALL 4 viewport edges & corners converging inward
      const clouds: SmokeCloud[] = Array.from({ length: cloudCount }, (_, i) => {
        const edge = i % 4; // 0=left, 1=right, 2=top, 3=bottom
        const jitterAlong = Math.random();
        const pad = baseDiag * 0.24;

        let startX = 0;
        let startY = 0;
        if (edge === 0) {
          startX = -pad;
          startY = H * jitterAlong;
        } else if (edge === 1) {
          startX = W + pad;
          startY = H * jitterAlong;
        } else if (edge === 2) {
          startX = W * jitterAlong;
          startY = -pad;
        } else {
          startX = W * jitterAlong;
          startY = H + pad;
        }

        // Converge into full overlapping interior coverage
        const targetX = W * (0.12 + Math.random() * 0.76);
        const targetY = H * (0.1 + Math.random() * 0.8);

        // Disperse gently outward past edges/upward as Night Mode reveals
        const outAngle = Math.atan2(targetY - H * 0.5, targetX - W * 0.5) + (Math.random() - 0.5) * 0.5;
        const exitDist = baseDiag * (0.48 + Math.random() * 0.35);

        return {
          startX,
          startY,
          targetX,
          targetY,
          exitX: targetX + Math.cos(outAngle) * exitDist,
          exitY: targetY + Math.sin(outAngle) * exitDist - 40,
          radius: baseDiag * (isMobile ? 0.38 : 0.28) * (0.75 + Math.random() * 0.62),
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.65,
          delay: (i % 6) * 0.025,
          spriteIndex: sprites.length > 1 && i % 3 === 0 ? 1 + (i % (sprites.length - 1)) : 0,
          density: 0.78 + Math.random() * 0.22,
        };
      });

      // Subtle glowing cyan particles drifting inside the dark volumetric smoke
      const emberCount = isMobile ? 22 : 40;
      const embers: EnergyParticle[] = Array.from({ length: emberCount }, (_, i) => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 1.15,
        vy: -0.35 - Math.random() * 0.9,
        size: 1.2 + Math.random() * 2.1,
        alpha: 0.45 + Math.random() * 0.5,
        hue: i % 6 === 0 ? 'coral' : 'cyan',
        phase: Math.random() * Math.PI * 2,
      }));

      const renderDarkSmoke = (now: number) => {
        const rawT = clamp01((now - startTime) / DURATION);

        if (!committed && rawT >= COMMIT_AT) {
          committed = true;
          commitRef.current('dark');
        }

        ctx.clearRect(0, 0, W, H);

        // 1. Edge-closing dark volumetric vignette (eliminates any white/black gaps)
        if (rawT <= 0.60) {
          const closeT = easeInOutCubic(rawT / 0.48);
          const innerR = Math.max(0, maxRadius * (1 - closeT * 1.18));
          const outerR = Math.max(innerR + 180, maxRadius * 1.15);
          const edgeGrad = ctx.createRadialGradient(W * 0.5, H * 0.5, innerR, W * 0.5, H * 0.5, outerR);
          edgeGrad.addColorStop(0, `rgba(4, 6, 11, ${(closeT * 0.75).toFixed(3)})`);
          edgeGrad.addColorStop(0.55, `rgba(4, 6, 11, ${Math.min(1, closeT * 1.18).toFixed(3)})`);
          edgeGrad.addColorStop(1, `rgba(2, 3, 6, ${Math.min(1, closeT * 1.35).toFixed(3)})`);
          ctx.fillStyle = edgeGrad;
          ctx.fillRect(0, 0, W, H);

          // Hold full 100% opaque obsidian veil right through commit beat (t = 0.44 -> 0.60)
          if (rawT >= 0.42) {
            const peak = easeOutCubic((rawT - 0.42) / 0.08);
            ctx.fillStyle = `rgba(3, 4, 7, ${peak.toFixed(3)})`;
            ctx.fillRect(0, 0, W, H);
          }
        } else {
          // Smoothly lift core obsidian veil as smoke disperses to reveal Night Mode
          const liftT = easeOutCubic((rawT - 0.60) / 0.34);
          const coreAlpha = 1 - liftT;
          if (coreAlpha > 0.004) {
            ctx.fillStyle = `rgba(3, 4, 7, ${coreAlpha.toFixed(3)})`;
            ctx.fillRect(0, 0, W, H);
          }
        }

        // 2. Layered Volumetric Dark Smoke Clouds billowing in -> covering -> dispersing out
        for (const c of clouds) {
          const sprite = sprites[c.spriteIndex] || sprites[0];
          if (!sprite) continue;

          let x = c.targetX;
          let y = c.targetY;
          let scale = 1;
          let alpha = 0;

          if (rawT <= 0.54) {
            const p = easeOutCubic((rawT - c.delay) / Math.max(0.25, 0.5 - c.delay));
            x = c.startX + (c.targetX - c.startX) * p;
            y = c.startY + (c.targetY - c.startY) * p;
            scale = 0.78 + p * 0.42;
            alpha = c.density * easeOutCubic(p * 1.25);
          } else {
            const p = easeOutCubic((rawT - 0.54) / 0.46);
            x = c.targetX + (c.exitX - c.targetX) * p;
            y = c.targetY + (c.exitY - c.targetY) * p;
            scale = 1.2 + p * 0.48;
            alpha = c.density * (1 - easeInOutCubic(p));
          }

          if (alpha <= 0.008) continue;

          const drawW = c.radius * 2 * scale * (c.spriteIndex > 0 ? 1.35 : 1);
          const drawH = c.radius * 2 * scale * (c.spriteIndex > 0 ? 0.85 : 1);

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(c.rotation + rawT * c.rotSpeed);
          ctx.globalAlpha = clamp01(alpha);
          ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.restore();
        }

        // 3. Subtle Cyan Glowing Particles drifting inside the dark volumetric smoke
        const emberEnv =
          rawT < 0.16 ? rawT / 0.16 : rawT > 0.68 ? 1 - (rawT - 0.68) / 0.32 : 1;
        if (emberEnv > 0.01) {
          ctx.save();
          for (const e of embers) {
            e.x += e.vx;
            e.y += e.vy;
            e.phase += 0.14;
            const glow = 0.55 + 0.45 * Math.sin(e.phase);
            const a = e.alpha * emberEnv * glow;

            const rgb = e.hue === 'coral' ? '255, 90, 95' : '34, 211, 238';
            // Soft outer halo
            const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.size * 4.5);
            g.addColorStop(0, `rgba(${rgb}, ${(a * 0.85).toFixed(3)})`);
            g.addColorStop(0.45, `rgba(${rgb}, ${(a * 0.25).toFixed(3)})`);
            g.addColorStop(1, `rgba(${rgb}, 0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.size * 4.5, 0, Math.PI * 2);
            ctx.fill();

            // Crisp pinpoint core
            ctx.fillStyle = `rgba(224, 242, 254, ${Math.min(1, a * 1.1).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.size * 0.72, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        if (rawT < 1) {
          rafId = window.requestAnimationFrame(renderDarkSmoke);
        } else {
          ctx.clearRect(0, 0, W, H);
          completeRef.current();
        }
      };

      renderDarkSmoke(startTime);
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
      className="theme-fx-overlay pointer-events-none fixed inset-0 z-[95] overflow-hidden select-none"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
