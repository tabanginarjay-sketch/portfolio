'use client';

import React, { useEffect, useRef } from 'react';

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  twinkleSpeed: number;
  color: 'cyan' | 'red' | 'neutral';
  shape: 'dot' | 'bit';
}

interface LightStreak {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  maxAlpha: number;
  life: number;
  maxLife: number;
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
    let scale = isMobile ? 0.6 : 0.85;
    let width = Math.max(Math.round(window.innerWidth * scale), 200);
    let height = Math.max(Math.round(window.innerHeight * scale), 280);

    const resize = () => {
      isMobile = window.innerWidth < 768;
      scale = isMobile ? 0.6 : 0.85;
      const nextW = Math.max(Math.round(window.innerWidth * scale), 200);
      const nextH = Math.max(Math.round(window.innerHeight * scale), 280);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        width = canvas.width = nextW;
        height = canvas.height = nextH;
      }
    };
    resize();

    const particleCount = isMobile ? 16 : 32;
    const particles: DustParticle[] = Array.from({ length: particleCount }, (_, i) => {
      const colorRoll = i % 5;
      const color: DustParticle['color'] =
        colorRoll === 0 ? 'cyan' : colorRoll === 1 ? 'red' : 'neutral';
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.18,
        vy: -0.06 - Math.random() * 0.18,
        size: 1.05 + Math.random() * 1.45,
        alpha: 0.22 + Math.random() * 0.3,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.016 + Math.random() * 0.02,
        color,
        shape: i % 4 === 0 ? 'bit' : 'dot',
      };
    });

    const streaks: LightStreak[] = [];
    let nextStreakIn = 1200 + Math.random() * 1600;

    const spawnStreak = () => {
      if (streaks.length >= (isMobile ? 1 : 2)) return;
      const fromLeft = Math.random() > 0.45;
      const color: 'cyan' | 'red' = Math.random() > 0.46 ? 'cyan' : 'red';
      const speed = (isMobile ? 2.2 : 3.2) + Math.random() * 2.0;
      const angle = fromLeft
        ? (Math.random() - 0.5) * 0.22
        : Math.PI + (Math.random() - 0.5) * 0.22;

      streaks.push({
        x: fromLeft ? -120 : width + 120,
        y: height * (0.12 + Math.random() * 0.76),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: (isMobile ? 80 : 155) + Math.random() * 100,
        maxAlpha: color === 'cyan' ? 0.23 : 0.21,
        life: 0,
        maxLife: 105 + Math.random() * 65,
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
      spotDirty = true;
      if (!pointerActive && spotlightRef.current) {
        pointerActive = true;
        spotlightRef.current.style.opacity = '1';
      }
    };

    const handleMouseLeave = () => {
      pointerActive = false;
      spotDirty = false;
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = '0';
      }
    };

    let rafId: number | null = null;
    let lastDrawTime = 0;

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const startLoop = () => {
      if (!isPageHidden && !isThemeFxPaused && rafId === null) {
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

      // Update grid & mouse spotlight ONLY when actually converging (0 idle style writes!)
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

      const frameInterval = isMobile ? 46 : 34; // ~22fps mobile, ~29fps desktop
      const elapsed = lastDrawTime === 0 ? frameInterval : now - lastDrawTime;
      if (lastDrawTime !== 0 && elapsed < frameInterval) return;
      lastDrawTime = now;

      ctx.clearRect(0, 0, width, height);

      // 1. Floating Star-Like Dust & Micro Digital Particles (perceptually matched for both Dark & Light Modes)
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.phase += p.twinkleSpeed;

        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const twinkle = 0.52 + 0.48 * Math.sin(p.phase);
        const baseAlpha = p.alpha * twinkle;

        // Light backgrounds need higher pigment density + deeper chroma to achieve visual parity with stars on pure black
        let rgb: string;
        let finalAlpha: number;
        if (p.color === 'cyan') {
          rgb = isLightMode ? '2, 132, 199' : '34, 211, 238';
          finalAlpha = Math.min(0.76, baseAlpha * (isLightMode ? 1.55 : 1.08));
        } else if (p.color === 'red') {
          rgb = isLightMode ? '225, 29, 72' : '255, 90, 95';
          finalAlpha = Math.min(0.72, baseAlpha * (isLightMode ? 1.45 : 1.05));
        } else {
          rgb = isLightMode ? '51, 65, 85' : '241, 245, 249';
          finalAlpha = Math.min(0.68, baseAlpha * (isLightMode ? 1.42 : 0.96));
        }

        const radius = p.size * (isLightMode ? 0.92 : 0.85);

        // Crisp circular star core + delicate 4-point starlight cross on hero stars (zero shadowBlur, 60fps safe)
        if (p.size > 1.85) {
          const arm = radius * 3.1;
          ctx.fillStyle = `rgba(${rgb}, ${(finalAlpha * (isLightMode ? 0.34 : 0.42)).toFixed(3)})`;
          ctx.fillRect(p.x - arm, p.y - 0.5, arm * 2, 1);
          ctx.fillRect(p.x - 0.5, p.y - arm, 1, arm * 2);
        }

        ctx.fillStyle = `rgba(${rgb}, ${finalAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Occasional subtle Cyan & Coral-Red Light Streaks (balanced visibility in both Dark & Light Modes)
      nextStreakIn -= elapsed;
      if (nextStreakIn <= 0) {
        spawnStreak();
        nextStreakIn = (isMobile ? 6500 : 4800) + Math.random() * 3200;
      }

      for (let i = streaks.length - 1; i >= 0; i--) {
        const s = streaks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life += 1;

        const lifeRatio = s.life / s.maxLife;
        const envelope =
          lifeRatio < 0.2
            ? lifeRatio / 0.2
            : lifeRatio > 0.75
              ? (1 - lifeRatio) / 0.25
              : 1;
        const currentAlpha = Math.min(
          0.42,
          Math.max(0, s.maxAlpha * envelope * (isLightMode ? 1.38 : 1.05))
        );

        const speedMag = Math.hypot(s.vx, s.vy) || 1;
        const tailX = s.x - (s.vx / speedMag) * s.length;
        const tailY = s.y - (s.vy / speedMag) * s.length;

        const grad = ctx.createLinearGradient(tailX, tailY, s.x, s.y);
        const rgb =
          s.color === 'cyan'
            ? isLightMode
              ? '2, 132, 199'
              : '34, 211, 238'
            : isLightMode
              ? '225, 29, 72'
              : '255, 90, 95';

        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(0.75, `rgba(${rgb}, ${(currentAlpha * 0.58).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb}, ${currentAlpha.toFixed(3)})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = isLightMode ? 1.35 : 1.15;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();

        if (
          s.life >= s.maxLife ||
          s.x < -s.length - 160 ||
          s.x > width + s.length + 160
        ) {
          streaks.splice(i, 1);
        }
      }
    };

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

      {/* Layer 2: Floating Dust, Digital Particles & Occasional Cyan/Red Light Streaks (strictly behind content!) */}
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
