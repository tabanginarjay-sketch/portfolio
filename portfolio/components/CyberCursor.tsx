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
    let lastTarget: EventTarget | null = null;

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let dotX = -100;
    let dotY = -100;
    let rafId: number | null = null;

    const applyTransforms = () => {
      const ringScale = pressed ? 0.82 : hoveringInput ? 0.65 : hoveringInteractive ? 1.42 : 1;
      const dotScale = pressed ? 1.35 : hoveringInteractive ? 0.6 : 1;
      ring.style.transform = `translate3d(${(ringX - 18).toFixed(1)}px, ${(ringY - 18).toFixed(1)}px, 0) scale(${ringScale})`;
      dot.style.transform = `translate3d(${(dotX - 3).toFixed(1)}px, ${(dotY - 3).toFixed(1)}px, 0) scale(${dotScale})`;
    };

    const wakeLoop = () => {
      if (enabled && visible && rafId === null) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const updateClasses = () => {
      const nextState = pressed
        ? 'pressed'
        : hoveringInput
          ? 'input'
          : hoveringInteractive
            ? 'interactive'
            : 'default';
      ring.dataset.state = nextState;
      dot.dataset.state = nextState;
      if (visible) applyTransforms();
    };

    const setVisibility = (show: boolean) => {
      if (visible === show) return;
      visible = show;
      const op = show ? '1' : '0';
      ring.style.opacity = op;
      dot.style.opacity = op;
      if (!show) stopLoop();
    };

    const animate = () => {
      rafId = null;
      if (!enabled || !visible) return;

      const rdx = targetX - ringX;
      const rdy = targetY - ringY;
      const ddx = targetX - dotX;
      const ddy = targetY - dotY;

      ringX += rdx * 0.2;
      ringY += rdy * 0.2;
      dotX += ddx * 0.55;
      dotY += ddy * 0.55;

      applyTransforms();

      // Demand-driven: auto-sleep once cursor settles (0% CPU when pointer is stationary!)
      if (
        Math.abs(rdx) > 0.2 ||
        Math.abs(rdy) > 0.2 ||
        Math.abs(ddx) > 0.2 ||
        Math.abs(ddy) > 0.2
      ) {
        rafId = window.requestAnimationFrame(animate);
      } else {
        ringX = targetX;
        ringY = targetY;
        dotX = targetX;
        dotY = targetY;
        applyTransforms();
      }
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
        applyTransforms();
      }

      // Cache target so we skip 99% of redundant closest() DOM walks on pixel moves
      if (e.target !== lastTarget) {
        lastTarget = e.target;
        const el = e.target as HTMLElement | null;
        const isInput = Boolean(el?.closest(TEXT_INPUT_SELECTOR));
        const isInteractive = !isInput && Boolean(el?.closest(INTERACTIVE_SELECTOR));

        if (isInput !== hoveringInput || isInteractive !== hoveringInteractive) {
          hoveringInput = isInput;
          hoveringInteractive = isInteractive;
          updateClasses();
        }
      }

      wakeLoop();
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
      lastTarget = null;
      setVisibility(false);
    };

    const handleTouch = () => {
      enabled = false;
      lastTarget = null;
      setVisibility(false);
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mousedown', handleDown, { passive: true });
    window.addEventListener('mouseup', handleUp, { passive: true });
    window.addEventListener('touchstart', handleTouch, { passive: true, once: true });
    document.documentElement.addEventListener('mouseleave', handleLeave);

    return () => {
      stopLoop();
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
