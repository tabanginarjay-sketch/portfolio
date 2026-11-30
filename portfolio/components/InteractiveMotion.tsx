'use client';

import React, { useEffect, useRef, useState } from 'react';

/**
 * MagneticWrap
 * Subtle cursor-following pull for primary CTA buttons (desktop fine-pointer only).
 * Automatically disabled on touch devices and prefers-reduced-motion.
 */
export function MagneticWrap({
  children,
  className = '',
  strength = 0.22,
  maxOffset = 6,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  maxOffset?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const canAnimateRef = useRef<boolean>(false);

  useEffect(() => {
    canAnimateRef.current =
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !canAnimateRef.current) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    const clampedX = Math.max(-maxOffset, Math.min(maxOffset, dx));
    const clampedY = Math.max(-maxOffset, Math.min(maxOffset, dy));
    el.style.transform = `translate3d(${clampedX.toFixed(2)}px, ${clampedY.toFixed(2)}px, 0)`;
  };

  const handleMouseLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = 'translate3d(0, 0, 0)';
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`inline-block transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * TiltCard
 * Subtle 3D perspective tilt + cursor-reactive cyan/red ambient sheen for project cards.
 * Zero React state updates on mousemove; disabled on touch devices & reduced motion.
 */
export function TiltCard({
  children,
  className = '',
  maxTilt = 4.2,
  reveal = 'zoom',
  revealDelayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  reveal?: string;
  revealDelayMs?: number;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const canAnimateRef = useRef<boolean>(false);

  useEffect(() => {
    canAnimateRef.current =
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el || !canAnimateRef.current) return;

    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width - 0.5; // -0.5 .. 0.5
    const py = y / rect.height - 0.5;

    const rotY = (px * maxTilt * 2).toFixed(2);
    const rotX = (-py * maxTilt * 2).toFixed(2);

    el.style.setProperty('--mx', `${x.toFixed(0)}px`);
    el.style.setProperty('--my', `${y.toFixed(0)}px`);
    el.style.setProperty('--tilt-active', '1');
    el.style.transform = `perspective(1000px) rotateX(${rotX}deg) rotateY(${rotY}deg) translate3d(0, -5px, 0)`;
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--tilt-active', '0');
    el.style.transform = '';
  };

  return (
    <div
      data-reveal={reveal}
      style={{ '--reveal-delay': `${revealDelayMs}ms` } as React.CSSProperties}
      className="h-full"
    >
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={`tilt-card-surface relative h-full transition-[transform,border-color,box-shadow] duration-300 ease-out will-change-transform ${className}`}
      >
        {/* Interactive subtle cyan/red radial light sheen on desktop hover */}
        <div
          aria-hidden="true"
          className="tilt-card-sheen pointer-events-none absolute inset-0 z-10 rounded-[inherit] transition-opacity duration-300"
        />
        {children}
      </div>
    </div>
  );
}

/**
 * AnimatedTimeline
 * Wraps the Work Experience timeline with a scroll-linked glowing red-to-cyan progress beam
 * and a luminous pulse dot riding the active scroll edge.
 */
export function AnimatedTimeline({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const progressLineRef = useRef<HTMLDivElement | null>(null);
  const headDotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const progressLine = progressLineRef.current;
    const headDot = headDotRef.current;
    if (!container || !progressLine || !headDot) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      progressLine.style.transform = 'scaleY(1)';
      headDot.style.opacity = '0';
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const rect = container.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.78;
      const total = Math.max(rect.height, 1);
      const raw = (start - rect.top) / total;
      const clamped = Math.min(Math.max(raw, 0), 1);

      progressLine.style.transform = `scaleY(${clamped.toFixed(4)})`;
      headDot.style.transform = `translate3d(-50%, ${(clamped * (rect.height - 24)).toFixed(1)}px, 0)`;
      headDot.style.opacity = clamped > 0.02 && clamped < 0.995 ? '1' : '0';
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative pl-5 sm:pl-8 space-y-5 sm:space-y-6 ${className}`}>
      {/* Static muted rail */}
      <div
        aria-hidden="true"
        className="timeline-track-base pointer-events-none absolute left-[7px] top-3 bottom-3 w-[2px] rounded-full bg-zinc-800/80"
      />
      {/* Scroll-driven glowing progress beam */}
      <div
        ref={progressLineRef}
        aria-hidden="true"
        style={{ transform: 'scaleY(0)' }}
        className="pointer-events-none absolute left-[7px] top-3 bottom-3 w-[2px] origin-top rounded-full bg-gradient-to-b from-[#22D3EE] via-[#FF5A5F] to-[#FA5252] shadow-[0_0_12px_rgba(255,90,95,0.65)] will-change-transform"
      />
      {/* Leading luminous plasma spark */}
      <div
        ref={headDotRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute left-[8px] top-3 h-2.5 w-2.5 rounded-full bg-[#22D3EE] shadow-[0_0_12px_rgba(34,211,238,0.95),0_0_20px_rgba(255,90,95,0.6)] transition-opacity duration-200 will-change-transform"
      />
      {children}
    </div>
  );
}

/**
 * SkillMeterBar
 * Scroll-triggered GPU progress bar (`scaleX`) for Skills & Engineering Stack cards.
 */
const ACCENT_STYLES = {
  rose: {
    bar: 'from-[#FF5A5F] to-[#FA5252]',
    glow: 'shadow-[0_0_10px_rgba(255,90,95,0.45)]',
    text: 'text-[#FF5A5F]',
  },
  amber: {
    bar: 'from-amber-400 to-[#FF5A5F]',
    glow: 'shadow-[0_0_10px_rgba(251,191,36,0.4)]',
    text: 'text-amber-400',
  },
  emerald: {
    bar: 'from-emerald-400 to-[#22D3EE]',
    glow: 'shadow-[0_0_10px_rgba(52,211,153,0.4)]',
    text: 'text-emerald-400',
  },
  cyan: {
    bar: 'from-[#22D3EE] to-sky-400',
    glow: 'shadow-[0_0_10px_rgba(34,211,238,0.45)]',
    text: 'text-cyan-400',
  },
  purple: {
    bar: 'from-purple-400 to-[#22D3EE]',
    glow: 'shadow-[0_0_10px_rgba(192,132,252,0.4)]',
    text: 'text-purple-400',
  },
} as const;

export function SkillMeterBar({
  label,
  percentage,
  accent = 'rose',
  delayMs = 0,
}: {
  label: string;
  percentage: number;
  accent?: keyof typeof ACCENT_STYLES;
  delayMs?: number;
}) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setFilled(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setFilled(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const palette = ACCENT_STYLES[accent];

  return (
    <div ref={barRef} className="space-y-1.5 pt-1">
      <div className="flex items-center justify-between text-[10.5px] font-mono">
        <span className="uppercase tracking-wider text-zinc-400">{label}</span>
        <span className={`font-bold tabular-nums ${palette.text}`}>{percentage}%</span>
      </div>
      <div className="skill-meter-track h-1.5 w-full overflow-hidden rounded-full bg-zinc-900/90 border border-zinc-800/80">
        <div
          style={{
            transform: `scaleX(${filled ? percentage / 100 : 0})`,
            transitionDelay: `${delayMs}ms`,
          }}
          className={`h-full w-full origin-left rounded-full bg-gradient-to-r ${palette.bar} ${palette.glow} transition-transform duration-900 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform`}
        />
      </div>
    </div>
  );
}

/**
 * HeroParallaxLayer
 * Subtle multi-layer scroll + pointer parallax wrapper for Hero columns.
 * Strictly disabled on touch devices, small screens, and prefers-reduced-motion.
 */
export function HeroParallaxLayer({
  children,
  className = '',
  scrollSpeed = 0.04,
  mouseDepth = 6,
}: {
  children: React.ReactNode;
  className?: string;
  scrollSpeed?: number;
  mouseDepth?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || reducedMotion || window.innerWidth < 768) return;

    let targetMX = 0;
    let targetMY = 0;
    let curMX = 0;
    let curMY = 0;
    let curScroll = 0;
    let rafId = 0;

    const handleMouse = (e: MouseEvent) => {
      if (window.scrollY > window.innerHeight * 1.1) return;
      targetMX = (e.clientX / window.innerWidth - 0.5) * 2 * mouseDepth;
      targetMY = (e.clientY / window.innerHeight - 0.5) * 2 * (mouseDepth * 0.65);
    };

    const handleLeave = () => {
      targetMX = 0;
      targetMY = 0;
    };

    const tick = () => {
      rafId = window.requestAnimationFrame(tick);
      if (document.hidden) return;
      const scrollY = Math.min(window.scrollY, 640);
      curScroll += (scrollY * scrollSpeed - curScroll) * 0.14;
      curMX += (targetMX - curMX) * 0.08;
      curMY += (targetMY - curMY) * 0.08;

      if (window.scrollY > window.innerHeight * 1.25) return;
      el.style.transform = `translate3d(${curMX.toFixed(2)}px, ${(curMY - curScroll).toFixed(2)}px, 0)`;
    };

    window.addEventListener('mousemove', handleMouse, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMouse);
      document.documentElement.removeEventListener('mouseleave', handleLeave);
      el.style.transform = '';
    };
  }, [scrollSpeed, mouseDepth]);

  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}
