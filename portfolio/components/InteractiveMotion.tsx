'use client';

import React, { useEffect, useRef, useState } from 'react';

/**
 * MagneticWrap
 * Subtle cursor-following pull for primary CTA buttons (desktop fine-pointer only).
 * Caches bounding rect on mouseenter and throttles via rAF for zero layout thrashing.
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
  const rectRef = useRef<DOMRect | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    canAnimateRef.current =
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseEnter = () => {
    const el = ref.current;
    if (!el || !canAnimateRef.current) return;
    rectRef.current = el.getBoundingClientRect();
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !canAnimateRef.current) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current) return;

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      const rect = rectRef.current || el.getBoundingClientRect();
      const dx = (clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (clientY - (rect.top + rect.height / 2)) * strength;
      const clampedX = Math.max(-maxOffset, Math.min(maxOffset, dx));
      const clampedY = Math.max(-maxOffset, Math.min(maxOffset, dy));
      el.style.transform = `translate3d(${clampedX.toFixed(2)}px, ${clampedY.toFixed(2)}px, 0)`;
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    rectRef.current = null;
    const el = ref.current;
    if (!el) return;
    el.style.transform = 'translate3d(0, 0, 0)';
  };

  return (
    <div
      ref={ref}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`inline-block transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * TiltCard
 * Subtle 3D perspective tilt + cursor-reactive cyan/red ambient sheen for project cards.
 * Caches rect on enter + rAF-throttled pointer updates -> zero layout thrashing!
 */
export function TiltCard({
  children,
  className = '',
  maxTilt = 1.8,
  reveal = 'up',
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
  const rectRef = useRef<DOMRect | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    canAnimateRef.current =
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseEnter = () => {
    const el = cardRef.current;
    if (!el || !canAnimateRef.current) return;
    rectRef.current = el.getBoundingClientRect();
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el || !canAnimateRef.current) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current) return;

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      const rect = rectRef.current || el.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const px = x / rect.width - 0.5;
      const py = y / rect.height - 0.5;

      const rotY = (px * maxTilt * 2).toFixed(2);
      const rotX = (-py * maxTilt * 2).toFixed(2);

      el.style.setProperty('--mx', `${x.toFixed(0)}px`);
      el.style.setProperty('--my', `${y.toFixed(0)}px`);
      el.style.setProperty('--tilt-active', '1');
      el.style.transform = `perspective(1200px) rotateX(${rotX}deg) rotateY(${rotY}deg) translate3d(0, -4px, 0)`;
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    rectRef.current = null;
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
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={`tilt-card-surface relative h-full transition-[transform,border-color,box-shadow] duration-300 ease-out ${className}`}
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
 * Wraps the Work Experience timeline with a scroll-linked glowing red-to-cyan progress beam.
 * Viewport-gated via IntersectionObserver so 0 scroll layout reads occur when off-screen!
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
    let isNearViewport = false;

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
      if (!isNearViewport || rafId) return;
      rafId = window.requestAnimationFrame(update);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isNearViewport = entries[0]?.isIntersecting ?? false;
        if (isNearViewport) scheduleUpdate();
      },
      { rootMargin: '250px 0px' }
    );
    observer.observe(container);

    update();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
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
        className="pointer-events-none absolute left-[7px] top-3 bottom-3 w-[2px] origin-top rounded-full bg-gradient-to-b from-[#38BDF8] via-[#6366F1] to-[#A855F7] shadow-[0_0_12px_rgba(99,102,241,0.65)] will-change-transform"
      />
      {/* Leading luminous plasma spark */}
      <div
        ref={headDotRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute left-[8px] top-3 h-2.5 w-2.5 rounded-full bg-[#38BDF8] shadow-[0_0_12px_rgba(56,189,248,0.95),0_0_20px_rgba(139,92,246,0.65)] transition-opacity duration-200 will-change-transform"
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
          className={`h-full w-full origin-left rounded-full bg-gradient-to-r ${palette.bar} ${palette.glow} transition-transform duration-900 ease-[cubic-bezier(0.22,1,0.36,1)]`}
        />
      </div>
    </div>
  );
}

/**
 * HeroParallaxLayer
 * Demand-driven scroll + pointer parallax wrapper for Hero columns (desktop only).
 * Automatically sleeps when motion settles -> ZERO idle 60fps CPU/GPU usage!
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
    let targetScroll = Math.min(window.scrollY, 640) * scrollSpeed;
    let curMX = 0;
    let curMY = 0;
    let curScroll = targetScroll;
    let rafId: number | null = null;

    const wake = () => {
      if (rafId === null && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      rafId = null;
      if (document.hidden || window.scrollY > window.innerHeight * 1.25) return;

      const dS = targetScroll - curScroll;
      const dX = targetMX - curMX;
      const dY = targetMY - curMY;

      curScroll += dS * 0.14;
      curMX += dX * 0.1;
      curMY += dY * 0.1;

      el.style.transform = `translate3d(${curMX.toFixed(2)}px, ${(curMY - curScroll).toFixed(2)}px, 0)`;

      if (Math.abs(dS) > 0.06 || Math.abs(dX) > 0.06 || Math.abs(dY) > 0.06) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleMouse = (e: MouseEvent) => {
      if (window.scrollY > window.innerHeight * 1.1) return;
      targetMX = (e.clientX / window.innerWidth - 0.5) * 2 * mouseDepth;
      targetMY = (e.clientY / window.innerHeight - 0.5) * 2 * (mouseDepth * 0.65);
      wake();
    };

    const handleScroll = () => {
      if (window.scrollY > window.innerHeight * 1.25) return;
      targetScroll = Math.min(window.scrollY, 640) * scrollSpeed;
      wake();
    };

    const handleLeave = () => {
      targetMX = 0;
      targetMY = 0;
      wake();
    };

    window.addEventListener('mousemove', handleMouse, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleLeave);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMouse);
      window.removeEventListener('scroll', handleScroll);
      document.documentElement.removeEventListener('mouseleave', handleLeave);
      el.style.transform = '';
    };
  }, [scrollSpeed, mouseDepth]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
