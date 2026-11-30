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
  alpha: number;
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
    const themeObserver = new MutationObserver(() => {
      isLightMode = document.documentElement.classList.contains('light');
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    // Low-resolution internal canvas (0.75x) for silky ~30fps particle motion with minimal GPU load
    const SCALE = 0.75;
    let width = Math.round(window.innerWidth * SCALE);
    let height = Math.round(window.innerHeight * SCALE);
    let isMobile = window.innerWidth < 768;

    const resize = () => {
      isMobile = window.innerWidth < 768;
      width = Math.max(Math.round(window.innerWidth * SCALE), 240);
      height = Math.max(Math.round(window.innerHeight * SCALE), 320);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };
    resize();

    const particleCount = isMobile ? 15 : 28;
    const particles: DustParticle[] = Array.from({ length: particleCount }, (_, i) => {
      const colorRoll = i % 5;
      const color: DustParticle['color'] =
        colorRoll === 0 ? 'cyan' : colorRoll === 1 ? 'red' : 'neutral';
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.08 - Math.random() * 0.24,
        size: 0.9 + Math.random() * 1.4,
        alpha: 0.14 + Math.random() * 0.26,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.015 + Math.random() * 0.02,
        color,
        shape: i % 6 === 0 ? 'bit' : 'dot',
      };
    });

    const streaks: LightStreak[] = [];
    let nextStreakIn = 900 + Math.random() * 1400;

    const spawnStreak = () => {
      if (streaks.length >= 2) return;
      const fromLeft = Math.random() > 0.45;
      const color: 'cyan' | 'red' = Math.random() > 0.46 ? 'cyan' : 'red';
      const speed = (isMobile ? 2.4 : 3.4) + Math.random() * 2.2;
      const angle = fromLeft
        ? (Math.random() - 0.5) * 0.22
        : Math.PI + (Math.random() - 0.5) * 0.22;

      streaks.push({
        x: fromLeft ? -140 : width + 140,
        y: height * (0.12 + Math.random() * 0.76),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: (isMobile ? 95 : 170) + Math.random() * 120,
        alpha: 0,
        maxAlpha: color === 'cyan' ? 0.24 : 0.22,
        life: 0,
        maxLife: 110 + Math.random() * 70,
        color,
      });
    };

    // Multi-layer scroll parallax + mouse ambient spotlight (desktop fine-pointer only)
    let scrollParallaxY = 0;
    let targetScrollY = 0;
    let mouseX = window.innerWidth * 0.5;
    let mouseY = window.innerHeight * 0.35;
    let spotX = mouseX;
    let spotY = mouseY;
    let pointerActive = false;

    const handleScroll = () => {
      targetScrollY = window.scrollY;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isFinePointer) return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!pointerActive && spotlightRef.current) {
        pointerActive = true;
        spotlightRef.current.style.opacity = '1';
      }
    };

    const handleMouseLeave = () => {
      pointerActive = false;
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = '0';
      }
    };

    let isPageHidden = document.hidden;
    const handleVisibility = () => {
      isPageHidden = document.hidden;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    if (isFinePointer) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
      document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    }

    let rafId = 0;
    let lastDrawTime = 0;
    const FRAME_INTERVAL = 33; // ~30fps cap for background particles

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (isPageHidden) return;

      // Smooth 60fps mouse ambient light & subtle grid scroll parallax (GPU transform only)
      scrollParallaxY += (targetScrollY - scrollParallaxY) * 0.1;
      if (gridRef.current && isFinePointer) {
        const offsetY = -(scrollParallaxY * 0.045) % 64;
        gridRef.current.style.transform = `translate3d(0, ${offsetY.toFixed(1)}px, 0)`;
      }

      if (isFinePointer && spotlightRef.current && pointerActive) {
        spotX += (mouseX - spotX) * 0.1;
        spotY += (mouseY - spotY) * 0.1;
        spotlightRef.current.style.transform = `translate3d(${(spotX - 240).toFixed(1)}px, ${(spotY - 240).toFixed(1)}px, 0)`;
      }

      const elapsed = now - lastDrawTime;
      if (elapsed < FRAME_INTERVAL) return;
      lastDrawTime = now;

      // Keep internal resolution synced even if viewport resized right after hydration
      const targetW = Math.max(Math.round(window.innerWidth * SCALE), 240);
      const targetH = Math.max(Math.round(window.innerHeight * SCALE), 320);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        width = canvas.width = targetW;
        height = canvas.height = targetH;
      }

      ctx.clearRect(0, 0, width, height);

      // 1. Floating Dust & Micro Digital Particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.phase += p.twinkleSpeed;

        if (p.y < -12) {
          p.y = height + 12;
          p.x = Math.random() * width;
        }
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        const twinkle = 0.55 + 0.45 * Math.sin(p.phase);
        const alpha = p.alpha * twinkle * (isLightMode ? 0.88 : 1);

        if (p.color === 'cyan') {
          ctx.fillStyle = isLightMode
            ? `rgba(8, 145, 178, ${alpha.toFixed(3)})`
            : `rgba(34, 211, 238, ${alpha.toFixed(3)})`;
        } else if (p.color === 'red') {
          ctx.fillStyle = isLightMode
            ? `rgba(225, 29, 72, ${(alpha * 0.85).toFixed(3)})`
            : `rgba(255, 90, 95, ${alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = isLightMode
            ? `rgba(71, 85, 105, ${(alpha * 0.72).toFixed(3)})`
            : `rgba(226, 232, 240, ${(alpha * 0.75).toFixed(3)})`;
        }

        if (p.shape === 'bit') {
          ctx.fillRect(p.x, p.y, p.size * 1.5, p.size * 1.5);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Occasional Sleek Cyan & Coral-Red Light Streaks
      nextStreakIn -= elapsed;
      if (nextStreakIn <= 0) {
        spawnStreak();
        nextStreakIn = (isMobile ? 4200 : 2800) + Math.random() * 2600;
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
        const currentAlpha = Math.max(0, s.maxAlpha * envelope * (isLightMode ? 0.82 : 1));

        const speedMag = Math.hypot(s.vx, s.vy) || 1;
        const tailX = s.x - (s.vx / speedMag) * s.length;
        const tailY = s.y - (s.vy / speedMag) * s.length;

        const grad = ctx.createLinearGradient(tailX, tailY, s.x, s.y);
        const rgb =
          s.color === 'cyan'
            ? isLightMode
              ? '8, 145, 178'
              : '34, 211, 238'
            : isLightMode
              ? '225, 29, 72'
              : '255, 90, 95';

        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(0.75, `rgba(${rgb}, ${(currentAlpha * 0.55).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb}, ${currentAlpha.toFixed(3)})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();

        if (
          s.life >= s.maxLife ||
          s.x < -s.length - 180 ||
          s.x > width + s.length + 180
        ) {
          streaks.splice(i, 1);
        }
      }
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (isFinePointer) {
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
