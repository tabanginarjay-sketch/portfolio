'use client';

import React, { useEffect, useRef } from 'react';
import { getPerfProfile, getPerfTier, subscribePerfTier, type PerfTier } from '../lib/adaptivePerf';

interface SmokeRibbon {
  imgIndex: number;
  x: number;
  y: number;
  vx: number;
  width: number;
  height: number;
  alpha: number;
  waveSpeed: number;
  waveAmp: number;
  phase: number;
  mouseSens: number;
}

export default function SmokeAtmosphere() {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    let isMobile = window.innerWidth < 768;
    let activeTier: PerfTier = getPerfTier();
    let perfProfile = getPerfProfile(activeTier, isMobile);
    let SCALE = isMobile ? 0.3 : 0.36;
    let width = 640;
    let height = 400;
    let clearGrad: CanvasGradient | null = null;
    let clearX = 320;
    let clearY = 140;
    let clearRadius = 160;

    const rebuildMaskGradient = () => {
      const mobileLayout = (wrapper.clientWidth || window.innerWidth) < 1024;
      clearX = width * 0.5;
      clearY = mobileLayout ? Math.min(height * 0.16, 175 * SCALE) : height * 0.34;
      clearRadius = mobileLayout
        ? Math.min(width * 0.45, 180 * SCALE)
        : Math.min(width * 0.28, 300 * SCALE);

      clearGrad = ctx.createRadialGradient(
        clearX,
        clearY,
        clearRadius * 0.1,
        clearX,
        clearY,
        clearRadius
      );
      clearGrad.addColorStop(0, 'rgba(0, 0, 0, 0.24)');
      clearGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.09)');
      clearGrad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    };

    const updateDimensions = () => {
      isMobile = window.innerWidth < 768;
      SCALE = isMobile ? 0.3 : 0.36;
      const cssW = Math.max(wrapper.clientWidth || window.innerWidth || 800, 320);
      const cssH = Math.max(wrapper.clientHeight || 600, 460);
      const newW = Math.round(cssW * SCALE);
      const newH = Math.round(cssH * SCALE);
      if (canvas.width !== newW || canvas.height !== newH) {
        width = canvas.width = newW;
        height = canvas.height = newH;
        ctx.imageSmoothingEnabled = true;
        rebuildMaskGradient();
      }
    };

    updateDimensions();

    let normMouseX = 0;
    let normMouseY = 0;
    let targetNormX = 0;
    let targetNormY = 0;
    let isVisible = true;
    let isPageHidden = document.hidden;
    let isLightMode = document.documentElement.classList.contains('light');
    let isThemeFxPaused = document.documentElement.classList.contains('theme-fx-active');

    const handleMouseMove = (e: MouseEvent) => {
      if (!isVisible || isPageHidden || isThemeFxPaused) return;
      targetNormX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetNormY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    // Dark Mode uses original silky photographic tendrils (screen blend);
    // Light Mode uses silky volumetric graphite-indigo photographic smoke wisps (0 CSS filter, 0 runtime pixel processing!)
    const darkImages = ['/images/smoke-tendril-1.png', '/images/smoke-tendril-2.png'].map((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      return img;
    });
    const lightImages = ['/images/smoke-vol-detail-1.webp?v=3', '/images/smoke-vol-detail-2.webp?v=3'].map((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      return img;
    });

    const sizeMul = isMobile ? 0.65 : 1;
    const allRibbons: SmokeRibbon[] = [
      { imgIndex: 0, x: width * 0.05, y: height * 0.35, vx: 0.17, width: 580 * sizeMul, height: 320 * sizeMul, alpha: 0.22, waveSpeed: 0.007, waveAmp: 14, phase: 0.0, mouseSens: 12 },
      { imgIndex: 1, x: width * 0.30, y: height * 0.42, vx: -0.15, width: 620 * sizeMul, height: 340 * sizeMul, alpha: 0.20, waveSpeed: 0.006, waveAmp: 16, phase: 1.1, mouseSens: -14 },
      { imgIndex: 0, x: width * 0.56, y: height * 0.50, vx: 0.15, width: 600 * sizeMul, height: 330 * sizeMul, alpha: 0.23, waveSpeed: 0.008, waveAmp: 12, phase: 2.3, mouseSens: 10 },
      { imgIndex: 1, x: width * 0.82, y: height * 0.38, vx: -0.16, width: 640 * sizeMul, height: 350 * sizeMul, alpha: 0.21, waveSpeed: 0.005, waveAmp: 17, phase: 3.5, mouseSens: -15 },
      { imgIndex: 0, x: width * 0.16, y: height * 0.66, vx: -0.14, width: 560 * sizeMul, height: 310 * sizeMul, alpha: 0.20, waveSpeed: 0.007, waveAmp: 15, phase: 4.2, mouseSens: -11 },
      { imgIndex: 1, x: width * 0.44, y: height * 0.68, vx: 0.15, width: 610 * sizeMul, height: 330 * sizeMul, alpha: 0.22, waveSpeed: 0.006, waveAmp: 13, phase: 5.1, mouseSens: 11 },
      { imgIndex: 0, x: width * 0.72, y: height * 0.72, vx: -0.14, width: 590 * sizeMul, height: 320 * sizeMul, alpha: 0.21, waveSpeed: 0.008, waveAmp: 16, phase: 0.8, mouseSens: -13 },
      { imgIndex: 1, x: width * 0.94, y: height * 0.56, vx: 0.13, width: 630 * sizeMul, height: 340 * sizeMul, alpha: 0.22, waveSpeed: 0.005, waveAmp: 14, phase: 2.9, mouseSens: 9 },
      { imgIndex: 0, x: width * 0.50, y: height * 0.28, vx: 0.12, width: 660 * sizeMul, height: 350 * sizeMul, alpha: 0.19, waveSpeed: 0.006, waveAmp: 15, phase: 1.8, mouseSens: 8 },
    ];
    const ribbons = allRibbons;
    let activeRibbonCount = Math.min(allRibbons.length, perfProfile.smokeRibbons);

    let animationFrameId: number | null = null;
    let time = 0;
    let lastFrameTime = 0;

    const drawFrame = (stepScale: number) => {
      time += 0.01 * stepScale;

      if (!isCoarsePointer && stepScale > 0) {
        const ease = Math.min(1, 0.06 * stepScale);
        normMouseX += (targetNormX - normMouseX) * ease;
        normMouseY += (targetNormY - normMouseY) * ease;
      }

      ctx.clearRect(0, 0, width, height);
      // Dark mode: pure photographic screen blend; Light mode: silky volumetric slate-indigo wisps (ZERO CSS filter!)
      ctx.globalCompositeOperation = isLightMode ? 'source-over' : 'screen';
      const activeSet = isLightMode ? lightImages : darkImages;
      const alphaBoost = isLightMode ? 1.55 : 1;

      const drawCount = Math.min(ribbons.length, activeRibbonCount);
      for (let i = 0; i < drawCount; i++) {
        const r = ribbons[i];
        const img = activeSet[r.imgIndex];
        if (!img.complete || img.naturalWidth === 0) continue;

        if (stepScale > 0) {
          r.x += r.vx * stepScale;
          r.phase += r.waveSpeed * stepScale;
          const span = width + r.width;
          if (r.vx > 0 && r.x > width + r.width * 0.5) {
            r.x -= span;
          } else if (r.vx < 0 && r.x < -r.width * 0.5) {
            r.x += span;
          }
        }

        const waveY = Math.sin(r.phase) * r.waveAmp;
        const waveX = Math.cos(r.phase * 0.7) * (r.waveAmp * 0.5);
        const posX = r.x + waveX + normMouseX * r.mouseSens;
        const posY = r.y + waveY + normMouseY * r.mouseSens;
        const pulseAlpha = r.alpha * alphaBoost * (0.9 + 0.1 * Math.sin(time * 1.2 + r.phase));

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pulseAlpha));
        ctx.translate(posX, posY);
        ctx.rotate(Math.sin(r.phase * 0.5) * 0.05);
        ctx.drawImage(img, -r.width / 2, -r.height / 2, r.width, r.height);
        ctx.restore();
      }

      if (clearGrad) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = clearGrad;
        ctx.beginPath();
        ctx.arc(clearX, clearY, clearRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';
    };

    const render = (now: number) => {
      if (!isVisible || isPageHidden || isThemeFxPaused || reducedMotion) {
        animationFrameId = null;
        return;
      }

      animationFrameId = requestAnimationFrame(render);

      const targetFrameMs = perfProfile.smokeFrameIntervalMs;
      const elapsed = now - lastFrameTime;
      if (lastFrameTime !== 0 && elapsed < targetFrameMs - 1) {
        return;
      }
      const stepScale = lastFrameTime === 0 ? 1 : Math.min(elapsed / 16.67, 3);
      lastFrameTime = now;

      drawFrame(stepScale);
    };

    const startLoop = () => {
      if (reducedMotion) return;
      if (isVisible && !isPageHidden && !isThemeFxPaused && animationFrameId === null) {
        lastFrameTime = 0;
        animationFrameId = requestAnimationFrame(render);
      }
    };

    const stopLoop = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };

    const onImageReady = () => {
      if (reducedMotion || !animationFrameId) drawFrame(0);
    };
    darkImages.forEach((im) => { im.onload = onImageReady; });
    lightImages.forEach((im) => { im.onload = onImageReady; });

    // Auto-pause during theme transitions & immediately repaint on theme commit
    const htmlObserver = new MutationObserver(() => {
      const nextLight = document.documentElement.classList.contains('light');
      const nextPaused = document.documentElement.classList.contains('theme-fx-active');
      const themeChanged = nextLight !== isLightMode;
      isLightMode = nextLight;
      isThemeFxPaused = nextPaused;

      if (isThemeFxPaused) {
        stopLoop();
      } else {
        if (themeChanged) drawFrame(0);
        startLoop();
      }
    });
    htmlObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const unsubscribePerf = subscribePerfTier((nextTier) => {
      activeTier = nextTier;
      perfProfile = getPerfProfile(activeTier, isMobile);
      activeRibbonCount = Math.min(allRibbons.length, perfProfile.smokeRibbons);
    });

    // Pause smoke loop completely when Hero scrolls out of view (0% CPU/GPU below the fold!)
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? false;
        if (isVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0 }
    );
    observer.observe(wrapper);

    const handleVisibilityChange = () => {
      isPageHidden = document.hidden;
      if (isPageHidden) stopLoop();
      else startLoop();
    };

    let resizeTimer: ReturnType<typeof setTimeout>;
    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        updateDimensions();
        perfProfile = getPerfProfile(activeTier, isMobile);
        activeRibbonCount = Math.min(allRibbons.length, perfProfile.smokeRibbons);
        if (reducedMotion) drawFrame(0);
      }, 160);
    };

    if (!isCoarsePointer && !reducedMotion) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
    }
    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    startLoop();

    return () => {
      stopLoop();
      unsubscribePerf();
      observer.disconnect();
      htmlObserver.disconnect();
      clearTimeout(resizeTimer);
      if (!isCoarsePointer && !reducedMotion) {
        window.removeEventListener('mousemove', handleMouseMove);
      }
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="absolute inset-0 overflow-hidden pointer-events-none z-10 select-none smoke-atmosphere-container"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block opacity-95 smoke-canvas"
      />
      {/* Ultra-lightweight static electric cobalt & violet ambient tint (ZERO mix-blend-mode GPU readback & ZERO opaque edge blockers!) */}
      <div
        aria-hidden="true"
        className="smoke-tint pointer-events-none absolute inset-0"
      />
    </div>
  );
}
