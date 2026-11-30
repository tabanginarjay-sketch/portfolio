'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

interface GeometricShapesProps {
  children?: React.ReactNode;
  className?: string;
}

const SCROLL_SWITCH_Y = 80;

export default function GeometricShapes({ children, className = '' }: GeometricShapesProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    let lastMobile = window.innerWidth < 768;
    setIsMobile(lastMobile);

    const checkMobile = () => {
      const next = window.innerWidth < 768;
      if (next !== lastMobile) {
        lastMobile = next;
        setIsMobile(next);
      }
    };

    let lastScrolled = window.scrollY > SCROLL_SWITCH_Y;
    setIsScrolled(lastScrolled);

    const handleScroll = () => {
      const nextScrolled = window.scrollY > SCROLL_SWITCH_Y;
      if (nextScrolled !== lastScrolled) {
        lastScrolled = nextScrolled;
        setIsScrolled(nextScrolled);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', checkMobile, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  if (children) {
    return (
      <div className={`relative flex items-center justify-center select-none ${className}`}>
        {/* 1. True 3D Planetary Orbiters — Direct siblings of portrait (z-20) with NO trapping opacity/transform parent,
            so z-30 genuinely sweeps IN FRONT of Ar-jay's suit and z-10 loops smoothly BEHIND his shoulders! */}

        {/* A. Cyan Glass Halo Ring */}
        <div
          aria-hidden="true"
          className="hero-orb-anchor absolute top-[56%] left-1/2 w-0 h-0 pointer-events-none anim-orbit-cyan"
          style={{
            animationPlayState: isScrolled ? 'paused' : 'running',
          }}
        >
          <div
            className={`transition-[opacity,transform] duration-300 ease-out ${
              isScrolled ? 'opacity-0 scale-75' : 'opacity-100 scale-100'
            }`}
          >
            <div className="orb-ring-cyan w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 lg:w-14 lg:h-14 rounded-full aspect-square border-[2px] sm:border-[2.5px] relative shrink-0 -translate-x-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* B. Coral Glass Halo Ring */}
        <div
          aria-hidden="true"
          className="hero-orb-anchor absolute top-[54%] left-1/2 w-0 h-0 pointer-events-none anim-orbit-coral"
          style={{
            animationPlayState: isScrolled ? 'paused' : 'running',
          }}
        >
          <div
            className={`transition-[opacity,transform] duration-300 ease-out ${
              isScrolled ? 'opacity-0 scale-75' : 'opacity-100 scale-100'
            }`}
            style={{ transitionDelay: isScrolled ? '40ms' : '40ms' }}
          >
            <div className="orb-ring-coral w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 lg:w-11 lg:h-11 rounded-full aspect-square border-[2px] sm:border-[2.5px] relative shrink-0 -translate-x-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* C. 3D Glossy Cyan Crystal Marble */}
        <div
          aria-hidden="true"
          className="hero-orb-anchor absolute top-[60%] left-1/2 w-0 h-0 pointer-events-none anim-orbit-dot"
          style={{
            animationPlayState: isScrolled ? 'paused' : 'running',
          }}
        >
          <div
            className={`transition-[opacity,transform] duration-300 ease-out ${
              isScrolled ? 'opacity-0 scale-75' : 'opacity-100 scale-100'
            }`}
            style={{ transitionDelay: isScrolled ? '80ms' : '80ms' }}
          >
            <div className="orb-marble-cyan w-4 h-4 sm:w-5 sm:h-5 md:w-5.5 md:h-5.5 lg:w-6.5 lg:h-6.5 rounded-full aspect-square relative shrink-0 -translate-x-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* 2. Ar-jay's Cutout Portrait (Foreground layer at z-20 — cleanly sandwiched between z-10 back & z-30 front!) */}
        <div className="relative z-20 flex items-center justify-center pointer-events-auto">
          {children}
        </div>

        {/* 3. Scrolled Ambient Margin Orbs — Portaled into #portfolio-stage at z-[4] (strictly behind z-20 cards),
            animated exclusively with pure-GPU transform + opacity (zero teleport, zero layout thrash) and
            balanced cleanly away from FloatingNavDock (top-right) & BackToTop (bottom-right). */}
        {mounted &&
          createPortal(
            <div
              aria-hidden="true"
              className="floating-orbs-layer fixed inset-0 pointer-events-none z-[4]"
            >
              {/* Orb 1: Upper-Left Cyan Glass Ring */}
              <div
                className="absolute pointer-events-none transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                style={{
                  left: isMobile ? '10px' : 'clamp(14px, 2.5vw, 42px)',
                  top: isMobile ? '28%' : '32%',
                  transform: isScrolled
                    ? 'translate3d(0, -50%, 0) scale(1)'
                    : 'translate3d(-18px, -50%, 0) scale(0.65)',
                  opacity: isScrolled ? (isMobile ? 0.42 : 0.76) : 0,
                  transitionDelay: isScrolled ? '40ms' : '0ms',
                }}
              >
                <div
                  className="anim-playful-bob-1"
                  style={{ animationPlayState: isScrolled ? 'running' : 'paused' }}
                >
                  <div className="orb-ring-cyan w-5 h-5 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-full aspect-square border-[2px] sm:border-[2.5px] relative shrink-0" />
                </div>
              </div>

              {/* Orb 2: Mid-Right Coral Glass Ring (cleanly centered between FloatingNavDock & BackToTop) */}
              <div
                className="absolute pointer-events-none transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                style={{
                  right: isMobile ? '10px' : 'clamp(14px, 2.5vw, 42px)',
                  top: '52%',
                  transform: isScrolled
                    ? 'translate3d(0, -50%, 0) scale(1)'
                    : 'translate3d(18px, -50%, 0) scale(0.65)',
                  opacity: isScrolled ? (isMobile ? 0.42 : 0.76) : 0,
                  transitionDelay: isScrolled ? '90ms' : '0ms',
                }}
              >
                <div
                  className="anim-playful-bob-2"
                  style={{ animationPlayState: isScrolled ? 'running' : 'paused' }}
                >
                  <div className="orb-ring-coral w-4 h-4 sm:w-8 sm:h-8 lg:w-10 lg:h-10 rounded-full aspect-square border-[2px] sm:border-[2.5px] relative shrink-0" />
                </div>
              </div>

              {/* Orb 3: Lower-Left 3D Cyan Crystal Marble (balances BackToTop on bottom-right) */}
              <div
                className="absolute pointer-events-none transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                style={{
                  left: isMobile ? '10px' : 'clamp(20px, 3.2vw, 52px)',
                  top: '76%',
                  transform: isScrolled
                    ? 'translate3d(0, -50%, 0) scale(1)'
                    : 'translate3d(-16px, -50%, 0) scale(0.65)',
                  opacity: isScrolled ? (isMobile ? 0.46 : 0.86) : 0,
                  transitionDelay: isScrolled ? '140ms' : '0ms',
                }}
              >
                <div
                  className="anim-playful-bob-3"
                  style={{ animationPlayState: isScrolled ? 'running' : 'paused' }}
                >
                  <div className="orb-marble-cyan w-3.5 h-3.5 sm:w-5.5 sm:h-5.5 lg:w-6.5 lg:h-6.5 rounded-full aspect-square relative shrink-0" />
                </div>
              </div>
            </div>,
            document.getElementById('portfolio-stage') || document.body
          )}
      </div>
    );
  }

  return (
    <div
      className={`relative h-20 md:h-20 lg:h-24 w-48 lg:w-52 mb-0 md:mb-2 lg:mb-3 select-none cursor-pointer group contain-layout ${className}`}
      title="Dynamic Animated Floating Shapes"
    >
      <div className="absolute top-1 right-24 w-16 h-16 pointer-events-none">
        <div className="orb-ring-cyan w-full h-full rounded-full border-[2.5px] anim-cyan-ring group-hover:scale-110 transition-transform duration-300" />
      </div>

      <div className="absolute top-4 right-16 w-10 h-10 pointer-events-none">
        <div className="orb-ring-coral w-full h-full rounded-full border-[2.5px] anim-coral-ring group-hover:scale-115 transition-transform duration-300" />
      </div>

      <div className="absolute top-12 right-6 w-7 h-7 pointer-events-none">
        <div className="orb-marble-cyan w-full h-full rounded-full anim-cyan-dot group-hover:scale-125 transition-transform duration-300" />
      </div>
    </div>
  );
}
