'use client';

import React, { useEffect, useRef } from 'react';
import { ArrowUp } from 'lucide-react';

const RADIUS = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function BackToTop() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const progressCircleRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const circle = progressCircleRef.current;
    if (!wrap || !circle) return;

    let docHeight = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    let visible = false;
    let rafId = 0;

    const recalcHeight = () => {
      docHeight = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    };

    const update = () => {
      rafId = 0;
      const y = window.scrollY;
      const shouldShow = y > 350;

      if (shouldShow !== visible) {
        visible = shouldShow;
        wrap.dataset.visible = shouldShow ? 'true' : 'false';
      }

      if (docHeight > 0 && shouldShow) {
        const progress = Math.min(1, Math.max(0, y / docHeight));
        const offset = CIRCUMFERENCE * (1 - progress);
        circle.style.strokeDashoffset = offset.toFixed(1);
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    const onResize = () => {
      recalcHeight();
      onScroll();
    };

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(recalcHeight);
      ro.observe(document.documentElement);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    update();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <div
      ref={wrapRef}
      data-visible="false"
      className="back-to-top-wrap fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-40 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] data-[visible=false]:opacity-0 data-[visible=false]:translate-y-8 data-[visible=false]:scale-75 data-[visible=false]:pointer-events-none data-[visible=true]:opacity-100 data-[visible=true]:translate-y-0 data-[visible=true]:scale-100 data-[visible=true]:pointer-events-auto"
    >
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Scroll back to top"
        className="group relative flex items-center justify-center w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-zinc-950/95 hover:bg-[#0D1020] border border-white/20 hover:border-violet-400/80 text-white hover:text-sky-300 shadow-[0_10px_28px_rgba(0,0,0,0.55)] hover:shadow-[0_0_24px_rgba(139,92,246,0.45)] hover:scale-110 active:scale-95 transition-[transform,border-color,color,box-shadow] duration-300 cursor-pointer back-to-top-btn"
        title="Back to Top"
      >
        {/* SVG Scroll Progress Circle (direct ref strokeDashoffset updates -> 0 React re-renders!) */}
        <svg
          className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none p-0.5"
          viewBox="0 0 48 48"
        >
          <circle
            cx="24"
            cy="24"
            r={RADIUS}
            className="stroke-white/10 fill-none"
            strokeWidth="2.5"
          />
          <circle
            ref={progressCircleRef}
            cx="24"
            cy="24"
            r={RADIUS}
            className="stroke-violet-400 fill-none"
            strokeWidth="2.5"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE}
            strokeLinecap="round"
          />
        </svg>

        <span className="relative z-10 flex items-center justify-center transition-transform duration-300 group-hover:-translate-y-1">
          <ArrowUp className="w-5 h-5 sm:w-5.5 sm:h-5.5 stroke-[2.5]" />
        </span>
      </button>
    </div>
  );
}
