'use client';

import React, { useEffect } from 'react';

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

/**
 * ThemeTransitionOverlay (BACKGROUND-ONLY LAYER — z-[2])
 *
 * Strictly positioned behind all foreground content (profile picture, hero text,
 * project screenshots, certificate images, photo edits, and navigation controls).
 *
 * - Night -> Light: Natural cinematic silver-white radial light bloom + subtle
 *   soft diagonal ambient studio rays expanding smoothly across the background.
 * - Light -> Night: Refined charcoal & obsidian atmospheric shadow gradients
 *   gently spreading inward from the viewport edges across the background.
 *
 * Uses pure GPU-composited transforms/opacity (zero canvas load, zero filters,
 * pointer-events: none) and unmounts cleanly once finished (~960ms).
 */
export default function ThemeTransitionOverlay({
  transition,
  onCommitTheme,
  onComplete,
}: ThemeTransitionOverlayProps) {
  useEffect(() => {
    if (!transition) return;

    const targetTheme: 'light' | 'dark' =
      transition.direction === 'to-light' ? 'light' : 'dark';

    // Synchronize the actual theme token transition cleanly into the background sweep
    const commitDelay = transition.direction === 'to-light' ? 140 : 170;
    const totalDuration = 980;

    const commitTimer = window.setTimeout(() => {
      onCommitTheme(targetTheme);
    }, commitDelay);

    const endTimer = window.setTimeout(() => {
      onComplete();
    }, totalDuration);

    return () => {
      window.clearTimeout(commitTimer);
      window.clearTimeout(endTimer);
    };
  }, [transition, onCommitTheme, onComplete]);

  if (!transition) return null;

  const isToLight = transition.direction === 'to-light';
  const styleVars = {
    '--fx-origin-x': `${Math.round(transition.originX)}px`,
    '--fx-origin-y': `${Math.round(transition.originY)}px`,
  } as React.CSSProperties;

  return (
    <div
      key={transition.id}
      aria-hidden="true"
      data-theme-transition={transition.direction}
      style={styleVars}
      className="theme-bg-fx-layer pointer-events-none fixed inset-0 z-[2] overflow-hidden select-none"
    >
      {isToLight ? (
        <>
          {/* 1. Natural expanding silver-white cinematic radial light bloom */}
          <div className="theme-fx-light-bloom" />
          {/* 2. Soft diffused studio ambient light rays */}
          <div className="theme-fx-light-rays" />
          {/* 3. Gentle silver-white background wash */}
          <div className="theme-fx-light-wash" />
        </>
      ) : (
        <>
          {/* 1. Natural charcoal-obsidian shadow spreading inward from viewport edges */}
          <div className="theme-fx-dark-vignette" />
          {/* 2. Soft atmospheric charcoal gradient wave */}
          <div className="theme-fx-dark-shadow-wave" />
          {/* 3. Subtle deep ambient darkening wash */}
          <div className="theme-fx-dark-wash" />
        </>
      )}
    </div>
  );
}
