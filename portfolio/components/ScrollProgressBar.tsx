'use client';

import React, { useEffect, useRef } from 'react';

export default function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const bar = barRef.current;
    const track = trackRef.current;
    if (!bar || !track) return;

    let docHeight = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    let trackShown = false;
    let rafId = 0;

    const recalcHeight = () => {
      docHeight = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    };

    const update = () => {
      rafId = 0;
      const scrollTop = window.scrollY;
      const progress = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;

      bar.style.transform = `scaleX(${progress.toFixed(4)})`;
      const show = scrollTop > 6;
      if (show !== trackShown) {
        trackShown = show;
        track.style.opacity = show ? '1' : '0';
      }
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    const onResize = () => {
      recalcHeight();
      scheduleUpdate();
    };

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(recalcHeight);
      ro.observe(document.documentElement);
    }

    update();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      style={{ opacity: 0 }}
      className="cyber-scroll-track pointer-events-none fixed top-0 inset-x-0 z-[65] h-[2.5px] bg-white/[0.04] transition-opacity duration-300"
    >
      <div
        ref={barRef}
        style={{ transform: 'scaleX(0)' }}
        className="h-full w-full origin-left bg-gradient-to-r from-[#38BDF8] via-[#6366F1] to-[#C026D3] shadow-[0_0_12px_rgba(99,102,241,0.6)] will-change-transform"
      />
    </div>
  );
}
