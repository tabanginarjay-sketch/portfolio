'use client';

import React, { useEffect, useRef } from 'react';
import {
  getPerfProfile,
  getPerfTier,
  reportFrameSample,
  subscribePerfTier,
  type PerfTier,
} from '../lib/adaptivePerf';

interface StarParticle {
  x: number;
  y: number;
  vx: number; // px / second
  vy: number; // px / second
  radius: number;
  alpha: number;
  phase: number;
  twinkleSpeed: number; // rad / second
  depth: 0 | 1 | 2;
  color: 'cyan' | 'red' | 'neutral';
  isGlint: boolean;
}

interface MeteorSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: 'cyan' | 'red';
}

interface Meteorite {
  x: number;
  y: number;
  vx: number; // px / second
  vy: number; // px / second
  tailLength: number;
  headRadius: number;
  maxAlpha: number;
  age: number;
  maxAge: number; // seconds
  sparkCooldown: number;
  color: 'cyan' | 'red';
}

export default function CyberAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let isLightMode = document.documentElement.classList.contains('light');
    let isThemeFxPaused = document.documentElement.classList.contains('theme-fx-active');
    let isPageHidden = document.hidden;

    let isMobile = window.innerWidth < 768;
    let activeTier: PerfTier = getPerfTier();
    let profile = getPerfProfile(activeTier, isMobile);

    let width = Math.max(Math.round(window.innerWidth * profile.canvasScale), 240);
    let height = Math.max(Math.round(window.innerHeight * profile.canvasScale), 320);
    canvas.width = width;
    canvas.height = height;

    const createStar = (idx: number, spreadFull: boolean): StarParticle => {
      const depthRoll = idx % 10;
      const depth: 0 | 1 | 2 = depthRoll < 5 ? 0 : depthRoll < 8 ? 1 : 2;
      const colorRoll = idx % 6;
      const color: StarParticle['color'] =
        colorRoll === 0 || colorRoll === 3 ? 'cyan' : colorRoll === 1 ? 'red' : 'neutral';

      // Multi-depth live cosmic drift (gentle breeze diagonally up-right + organic variance)
      const speedMul = depth === 0 ? 11 : depth === 1 ? 22 : 36;
      const baseAngle = -Math.PI * 0.32 + (Math.random() - 0.5) * 0.55;
      const speed = speedMul * (0.75 + Math.random() * 0.55) * profile.canvasScale;

      return {
        x: Math.random() * width,
        y: spreadFull ? Math.random() * height : height + 8,
        vx: Math.cos(baseAngle) * speed,
        vy: Math.sin(baseAngle) * speed,
        radius:
          (depth === 0
            ? 0.8 + Math.random() * 0.55
            : depth === 1
              ? 1.15 + Math.random() * 0.65
              : 1.65 + Math.random() * 0.85) * Math.max(0.78, profile.canvasScale * 0.9),
        alpha: depth === 0 ? 0.24 + Math.random() * 0.2 : depth === 1 ? 0.34 + Math.random() * 0.24 : 0.46 + Math.random() * 0.26,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: (depth === 2 ? 2.4 : 1.5) + Math.random() * 1.9,
        depth,
        color,
        isGlint: depth === 2,
      };
    };

    const stars: StarParticle[] = [];
    const syncStarCount = () => {
      const target = profile.starCount;
      while (stars.length < target) {
        stars.push(createStar(stars.length, true));
      }
      if (stars.length > target) {
        stars.length = target;
      }
    };
    syncStarCount();

    const resize = () => {
      const prevW = width;
      const prevH = height;
      isMobile = window.innerWidth < 768;
      profile = getPerfProfile(activeTier, isMobile);
      const nextW = Math.max(Math.round(window.innerWidth * profile.canvasScale), 240);
      const nextH = Math.max(Math.round(window.innerHeight * profile.canvasScale), 320);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        width = canvas.width = nextW;
        height = canvas.height = nextH;
        const rx = prevW > 0 ? nextW / prevW : 1;
        const ry = prevH > 0 ? nextH / prevH : 1;
        for (let i = 0; i < stars.length; i++) {
          stars[i].x *= rx;
          stars[i].y *= ry;
        }
      }
      syncStarCount();
    };

    const meteors: Meteorite[] = [];
    const sparks: MeteorSpark[] = [];
    // Trigger an opening shooting star quickly (~850ms) so visitors immediately experience the sky alive
    let nextMeteorMs = 850 + Math.random() * 650;

    const spawnMeteor = () => {
      if (meteors.length >= profile.maxMeteors) return;

      // Diagonal shooting star / bulalakaw entering from upper-left or upper-right sky
      const fromLeft = Math.random() > 0.38;
      const color: 'cyan' | 'red' = Math.random() > 0.35 ? 'cyan' : 'red';
      const angleDeg = 22 + Math.random() * 18; // 22°–40° natural downward meteor angle
      const rad = (angleDeg * Math.PI) / 180;
      const dirX = fromLeft ? Math.cos(rad) : -Math.cos(rad);
      const dirY = Math.sin(rad);

      const speed = (isMobile ? 380 : 520 + Math.random() * 240) * profile.canvasScale;
      const startX = fromLeft
        ? width * (-0.04 + Math.random() * 0.56)
        : width * (0.48 + Math.random() * 0.56);
      const startY = height * (0.02 + Math.random() * 0.34);

      meteors.push({
        x: startX,
        y: startY,
        vx: dirX * speed,
        vy: dirY * speed,
        tailLength: (isMobile ? 125 : 195 + Math.random() * 105) * profile.canvasScale,
        headRadius: (isMobile ? 2.1 : 2.6 + Math.random() * 0.9) * Math.max(0.85, profile.canvasScale * 0.92),
        maxAlpha: color === 'cyan' ? 0.96 : 0.92,
        age: 0,
        maxAge: 1.05 + Math.random() * 0.5,
        sparkCooldown: 0,
        color,
      });
    };

    // Scroll parallax & mouse spotlight (mutated ONLY when moving, never idle!)
    let scrollParallaxY = window.scrollY;
    let targetScrollY = window.scrollY;
    let mouseX = window.innerWidth * 0.5;
    let mouseY = window.innerHeight * 0.35;
    let spotX = mouseX;
    let spotY = mouseY;
    let normPointerX = 0;
    let normPointerY = 0;
    let pointerActive = false;
    let gridDirty = false;
    let spotDirty = false;

    const handleScroll = () => {
      targetScrollY = window.scrollY;
      gridDirty = true;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isFinePointer || isThemeFxPaused) return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      normPointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      normPointerY = (e.clientY / window.innerHeight - 0.5) * 2;
      spotDirty = true;
      if (!pointerActive && spotlightRef.current) {
        pointerActive = true;
        spotlightRef.current.style.opacity = '1';
      }
    };

    const handleMouseLeave = () => {
      pointerActive = false;
      spotDirty = false;
      normPointerX = 0;
      normPointerY = 0;
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = '0';
      }
    };

    let rafId: number | null = null;
    let lastRafTime = 0;
    let lastDrawTime = 0;

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const startLoop = () => {
      if (!isPageHidden && !isThemeFxPaused && rafId === null) {
        lastRafTime = 0;
        lastDrawTime = 0;
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const animate = (now: number) => {
      if (isPageHidden || isThemeFxPaused) {
        rafId = null;
        return;
      }
      rafId = window.requestAnimationFrame(animate);

      // Feed real rAF delta into the Adaptive FPS Governor (auto-scales quality per device!)
      if (lastRafTime !== 0) {
        reportFrameSample(now, now - lastRafTime);
      }
      lastRafTime = now;

      // Update grid & mouse spotlight ONLY when converging (0 idle DOM style writes!)
      if (gridDirty && gridRef.current && isFinePointer) {
        const diff = targetScrollY - scrollParallaxY;
        if (Math.abs(diff) < 0.25) {
          scrollParallaxY = targetScrollY;
          gridDirty = false;
        } else {
          scrollParallaxY += diff * 0.12;
        }
        const offsetY = -(scrollParallaxY * 0.045) % 64;
        gridRef.current.style.transform = `translate3d(0, ${offsetY.toFixed(1)}px, 0)`;
      }

      if (spotDirty && isFinePointer && spotlightRef.current && pointerActive) {
        const dx = mouseX - spotX;
        const dy = mouseY - spotY;
        if (Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) {
          spotX = mouseX;
          spotY = mouseY;
          spotDirty = false;
        } else {
          spotX += dx * 0.12;
          spotY += dy * 0.12;
        }
        spotlightRef.current.style.transform = `translate3d(${(spotX - 240).toFixed(1)}px, ${(spotY - 240).toFixed(1)}px, 0)`;
      }

      // Adaptive cadence: 0ms on 'high' (native 60/120/144Hz!), 16ms on 'medium', 32ms on 'low'
      const minInterval = profile.cyberFrameIntervalMs;
      const elapsedMs = lastDrawTime === 0 ? 16.67 : now - lastDrawTime;
      if (lastDrawTime !== 0 && minInterval > 0 && elapsedMs < minInterval - 1) {
        return;
      }
      lastDrawTime = now;
      const dtSec = Math.min(elapsedMs, 64) / 1000;

      ctx.clearRect(0, 0, width, height);

      // 1. Living Multi-Depth Twinkling Starfield (perceptually balanced for Dark & Light Mode)
      for (let i = 0; i < stars.length; i++) {
        const p = stars[i];
        const pointerDriftX = isFinePointer ? normPointerX * (p.depth + 1) * 5.5 : 0;
        const pointerDriftY = isFinePointer ? normPointerY * (p.depth + 1) * 4.0 : 0;

        p.x += (p.vx + pointerDriftX) * dtSec;
        p.y += (p.vy + pointerDriftY) * dtSec;
        p.phase += p.twinkleSpeed * dtSec;

        if (p.y < -12) {
          p.y = height + 10;
          p.x = Math.random() * width;
        } else if (p.y > height + 14) {
          p.y = -10;
          p.x = Math.random() * width;
        }
        if (p.x < -12) p.x = width + 10;
        else if (p.x > width + 12) p.x = -10;

        const twinkle = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(p.phase));
        const baseAlpha = p.alpha * twinkle;

        let rgb: string;
        let finalAlpha: number;
        if (p.color === 'cyan') {
          rgb = isLightMode ? '29, 78, 216' : '56, 189, 248';
          finalAlpha = Math.min(0.92, baseAlpha * (isLightMode ? 1.78 : 1.1));
        } else if (p.color === 'red') {
          rgb = isLightMode ? '109, 40, 217' : '168, 85, 247';
          finalAlpha = Math.min(0.88, baseAlpha * (isLightMode ? 1.68 : 1.06));
        } else {
          rgb = isLightMode ? '30, 41, 89' : '248, 250, 252';
          finalAlpha = Math.min(0.84, baseAlpha * (isLightMode ? 1.62 : 1.0));
        }

        const drawRadius = isLightMode ? p.radius * 1.12 : p.radius;

        // Delicate 4-point starlight crosshairs on hero depth-2 stars (crisp & zero shadowBlur)
        if (p.isGlint) {
          const arm = drawRadius * (2.8 + 1.2 * twinkle);
          ctx.fillStyle = `rgba(${rgb}, ${(finalAlpha * (isLightMode ? 0.56 : 0.46)).toFixed(3)})`;
          ctx.fillRect(p.x - arm, p.y - 0.6, arm * 2, 1.2);
          ctx.fillRect(p.x - 0.6, p.y - arm, 1.2, arm * 2);
        }

        ctx.fillStyle = `rgba(${rgb}, ${finalAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, drawRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Shooting Stars / Meteorites (Bulalakaw) with Incandescent Tapered Tail & Sparks
      nextMeteorMs -= dtSec * 1000;
      if (nextMeteorMs <= 0) {
        spawnMeteor();
        nextMeteorMs =
          profile.meteorMinDelayMs +
          Math.random() * (profile.meteorMaxDelayMs - profile.meteorMinDelayMs);
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx * dtSec;
        m.y += m.vy * dtSec;
        m.age += dtSec;

        const lifeRatio = m.age / m.maxAge;
        const envelope =
          lifeRatio < 0.14
            ? lifeRatio / 0.14
            : lifeRatio > 0.65
              ? Math.max(0, (1 - lifeRatio) / 0.35)
              : 1;
        const alpha = m.maxAlpha * envelope;

        const speedMag = Math.hypot(m.vx, m.vy) || 1;
        const ux = m.vx / speedMag;
        const uy = m.vy / speedMag;
        const px = -uy; // perpendicular unit vector for tapered meteor wedge
        const py = ux;

        // Tail expands quickly on entry and tapers gracefully on burnout
        const currentTail = m.tailLength * Math.min(1, lifeRatio * 5.5) * (0.45 + 0.55 * envelope);
        const tailX = m.x - ux * currentTail;
        const tailY = m.y - uy * currentTail;

        const trailRgb =
          m.color === 'cyan'
            ? isLightMode
              ? '37, 99, 235'
              : '56, 189, 248'
            : isLightMode
              ? '124, 58, 237'
              : '168, 85, 247';
        const coreRgb = isLightMode
          ? m.color === 'cyan'
            ? '29, 78, 216'
            : '109, 40, 217'
          : '255, 255, 255';

        // Tapered luminous tail wedge (looks like a true streaking meteorite, not a flat line!)
        const tailGrad = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
        tailGrad.addColorStop(0, `rgba(${trailRgb}, 0)`);
        tailGrad.addColorStop(0.55, `rgba(${trailRgb}, ${(alpha * 0.42).toFixed(3)})`);
        tailGrad.addColorStop(0.88, `rgba(${trailRgb}, ${(alpha * 0.85).toFixed(3)})`);
        tailGrad.addColorStop(1, `rgba(${coreRgb}, ${alpha.toFixed(3)})`);

        const halfHead = m.headRadius * 0.85;
        ctx.fillStyle = tailGrad;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(m.x + px * halfHead, m.y + py * halfHead);
        ctx.lineTo(m.x - px * halfHead, m.y - py * halfHead);
        ctx.closePath();
        ctx.fill();

        // Outer soft aura around meteor head (fast radial arc, zero shadowBlur)
        ctx.fillStyle = `rgba(${trailRgb}, ${(alpha * 0.28).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.headRadius * 3.1, 0, Math.PI * 2);
        ctx.fill();

        // Blazing meteorite core + crisp leading star flare
        ctx.fillStyle = `rgba(${coreRgb}, ${Math.min(1, alpha * 1.05).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.headRadius, 0, Math.PI * 2);
        ctx.fill();

        const flareArm = m.headRadius * 4.2 * envelope;
        ctx.fillStyle = `rgba(${coreRgb}, ${(alpha * 0.65).toFixed(3)})`;
        ctx.fillRect(m.x - flareArm, m.y - 0.65, flareArm * 2, 1.3);
        ctx.fillRect(m.x - 0.65, m.y - flareArm, 1.3, flareArm * 2);

        // Emit subtle trailing stardust sparks on medium/high tiers
        if (profile.meteorSparks && envelope > 0.35 && sparks.length < 28) {
          m.sparkCooldown -= dtSec;
          if (m.sparkCooldown <= 0) {
            m.sparkCooldown = 0.045;
            sparks.push({
              x: m.x - ux * (4 + Math.random() * 14) + (Math.random() - 0.5) * 4,
              y: m.y - uy * (4 + Math.random() * 14) + (Math.random() - 0.5) * 4,
              vx: -ux * (18 + Math.random() * 35) + (Math.random() - 0.5) * 26,
              vy: -uy * (18 + Math.random() * 35) + (Math.random() - 0.5) * 26 + 12,
              life: 0,
              maxLife: 0.28 + Math.random() * 0.26,
              size: (0.85 + Math.random() * 0.9) * Math.max(0.8, profile.canvasScale * 0.85),
              color: m.color,
            });
          }
        }

        if (
          m.age >= m.maxAge ||
          m.x < -m.tailLength - 120 ||
          m.x > width + m.tailLength + 120 ||
          m.y > height + m.tailLength + 120
        ) {
          meteors.splice(i, 1);
        }
      }

      // 3. Render Fading Meteorite Stardust Sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dtSec;
        sp.y += sp.vy * dtSec;
        sp.life += dtSec;

        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        const rem = 1 - sp.life / sp.maxLife;
        const rgb =
          sp.color === 'cyan'
            ? isLightMode
              ? '37, 99, 235'
              : '56, 189, 248'
            : isLightMode
              ? '124, 58, 237'
              : '168, 85, 247';
        ctx.fillStyle = `rgba(${rgb}, ${(rem * (isLightMode ? 0.65 : 0.72)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * (0.4 + 0.6 * rem), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const unsubscribePerf = subscribePerfTier((nextTier) => {
      activeTier = nextTier;
      resize();
    });

    const themeObserver = new MutationObserver(() => {
      isLightMode = document.documentElement.classList.contains('light');
      isThemeFxPaused = document.documentElement.classList.contains('theme-fx-active');
      if (isThemeFxPaused) stopLoop();
      else startLoop();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const handleVisibility = () => {
      isPageHidden = document.hidden;
      if (isPageHidden) stopLoop();
      else startLoop();
    };

    let resizeTimer: ReturnType<typeof setTimeout>;
    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 160);
    };

    window.addEventListener('resize', handleResize, { passive: true });
    if (isFinePointer) {
      window.addEventListener('scroll', handleScroll, { passive: true });
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
      document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    }
    document.addEventListener('visibilitychange', handleVisibility);

    startLoop();

    return () => {
      stopLoop();
      unsubscribePerf();
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (isFinePointer) {
        window.removeEventListener('scroll', handleScroll);
        window.removeEventListener('mousemove', handleMouseMove);
        document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
      }
      themeObserver.disconnect();
    };
  }, []);

  return (
    <>
      {/* Layer 1: Subtle Perspective Cyber Grid (depth layer behind translucent section surfaces) */}
      <div
        aria-hidden="true"
        className="cyber-grid-shell pointer-events-none fixed inset-0 z-[1] overflow-hidden select-none"
      >
        <div ref={gridRef} className="cyber-grid-plane" />
      </div>

      {/* Layer 2: Living Multi-Depth Starfield & Shooting Meteorites (strictly behind content!) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="cyber-particles-canvas pointer-events-none fixed inset-0 z-[3] h-full w-full select-none"
      />

      {/* Layer 3: Mouse-Reactive Ambient Lighting Spotlight (Desktop fine-pointer only, strictly behind content!) */}
      <div
        ref={spotlightRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="cyber-mouse-spotlight pointer-events-none fixed top-0 left-0 z-[3] hidden h-[480px] w-[480px] rounded-full transition-opacity duration-500 md:block select-none"
      />
    </>
  );
}
