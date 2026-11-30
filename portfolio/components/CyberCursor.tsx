'use client';

import React, { useEffect, useRef } from 'react';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [role="tab"], [role="slider"], summary, label, [data-cursor="interactive"]';
const TEXT_INPUT_SELECTOR = 'input, textarea, select';

export default function CyberCursor() {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!ring || !dot) return;

    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || reducedMotion) return;

    let enabled = true;
    let visible = false;
    let hoveringInteractive = false;
    let hoveringInput = false;
    let pressed = false;

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let dotX = -100;
    let dotY = -100;
    let rafId = 0;

    const updateClasses = () => {
      ring.dataset.state = pressed
        ? 'pressed'
        : hoveringInput
          ? 'input'
          : hoveringInteractive
            ? 'interactive'
            : 'default';
      dot.dataset.state = ring.dataset.state;
    };

    const setVisibility = (show: boolean) => {
      if (visible === show) return;
      visible = show;
      const op = show ? '1' : '0';
      ring.style.opacity = op;
      dot.style.opacity = op;
    };

    const handleMove = (e: MouseEvent) => {
      if (!enabled) return;
      targetX = e.clientX;
      targetY = e.clientY;

      if (!visible) {
        ringX = targetX;
        ringY = targetY;
        dotX = targetX;
        dotY = targetY;
        setVisibility(true);
      }

      const el = e.target as HTMLElement | null;
      const isInput = Boolean(el?.closest(TEXT_INPUT_SELECTOR));
      const isInteractive = !isInput && Boolean(el?.closest(INTERACTIVE_SELECTOR));

      if (isInput !== hoveringInput || isInteractive !== hoveringInteractive) {
        hoveringInput = isInput;
        hoveringInteractive = isInteractive;
        updateClasses();
      }
    };

    const handleDown = () => {
      if (!enabled) return;
      pressed = true;
      updateClasses();
    };

    const handleUp = () => {
      if (!enabled) return;
      pressed = false;
      updateClasses();
    };

    const handleLeave = () => {
      setVisibility(false);
    };

    // Permanently disable custom cursor if a touch interaction occurs (hybrid laptop/tablet)
    const handleTouch = () => {
      enabled = false;
      setVisibility(false);
    };

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (!enabled || !visible) return;

      ringX += (targetX - ringX) * 0.16;
      ringY += (targetY - ringY) * 0.16;
      dotX += (targetX - dotX) * 0.48;
      dotY += (targetY - dotY) * 0.48;

      const ringScale = pressed ? 0.82 : hoveringInput ? 0.65 : hoveringInteractive ? 1.42 : 1;
      const dotScale = pressed ? 1.35 : hoveringInteractive ? 0.6 : 1;

      ring.style.transform = `translate3d(${(ringX - 18).toFixed(1)}px, ${(ringY - 18).toFixed(1)}px, 0) scale(${ringScale})`;
      dot.style.transform = `translate3d(${(dotX - 3).toFixed(1)}px, ${(dotY - 3).toFixed(1)}px, 0) scale(${dotScale})`;
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mousedown', handleDown, { passive: true });
    window.addEventListener('mouseup', handleUp, { passive: true });
    window.addEventListener('touchstart', handleTouch, { passive: true, once: true });
    document.documentElement.addEventListener('mouseleave', handleLeave);

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchstart', handleTouch);
      document.documentElement.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        data-state="default"
        style={{ opacity: 0 }}
        className="cyber-cursor-ring pointer-events-none fixed top-0 left-0 z-[75] hidden h-9 w-9 rounded-full transition-[opacity,border-color,background-color,box-shadow] duration-200 md:block"
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        data-state="default"
        style={{ opacity: 0 }}
        className="cyber-cursor-dot pointer-events-none fixed top-0 left-0 z-[76] hidden h-1.5 w-1.5 rounded-full transition-[opacity,background-color] duration-150 md:block"
      />
    </>
  );
}
