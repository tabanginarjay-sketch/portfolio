'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

interface GeometricShapesProps {
  children?: React.ReactNode;
  className?: string;
}

export default function GeometricShapes({ children, className = '' }: GeometricShapesProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isFastScrolled, setIsFastScrolled] = useState(false);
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

    let lastScrolled = false;
    let lastFast = false;
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const y = window.scrollY;
          const nextScrolled = y > 40;
          const nextFast = y > 240;
          if (nextScrolled !== lastScrolled) {
            lastScrolled = nextScrolled;
            setIsScrolled(nextScrolled);
          }
          if (nextFast !== lastFast) {
            lastFast = nextFast;
            setIsFastScrolled(nextFast);
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', checkMobile, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  if (children) {
    const startLeft = isMobile ? '72%' : '50%';
    const startTop = isMobile ? '24%' : '44%';

    return (
      <div className={`relative flex items-center justify-center select-none ${className}`}>
        {/* 1. Hero 3D Continuous Orbital Halo System — refined subtlety, pauses automatically when scrolled! */}
        <div className="hero-orbit-group absolute top-[44%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-0 h-0 pointer-events-none opacity-80">
          {/* A. Hero Cyan Glowing Ring */}
          <div
            className={`absolute w-0 h-0 anim-orbit-cyan pointer-events-none transition-[opacity,transform] duration-220 ease-out ${
              isScrolled ? 'opacity-0 scale-115' : 'opacity-100 scale-100'
            }`}
            style={{
              transitionDelay: isScrolled ? '0ms' : '80ms',
              animationPlayState: isScrolled ? 'paused' : 'running',
            }}
          >
            <div
              className="w-11 h-11 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16 rounded-full aspect-square border-[2.5px] border-[#22D3EE] relative shrink-0 -translate-x-1/2 -translate-y-1/2"
              style={{
                boxShadow:
                  '0 0 20px rgba(34, 211, 238, 0.88), inset 0 0 10px rgba(34, 211, 238, 0.42)',
                background: 'radial-gradient(circle, rgba(34,211,238,0.22) 0%, transparent 72%)',
              }}
            />
          </div>

          {/* B. Hero Coral Glowing Ring */}
          <div
            className={`absolute w-0 h-0 anim-orbit-coral pointer-events-none transition-[opacity,transform] duration-220 ease-out ${
              isScrolled ? 'opacity-0 scale-115' : 'opacity-100 scale-100'
            }`}
            style={{
              transitionDelay: isScrolled ? '50ms' : '40ms',
              animationPlayState: isScrolled ? 'paused' : 'running',
            }}
          >
            <div
              className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 lg:w-12 lg:h-12 rounded-full aspect-square border-[2.5px] border-[#FF5A5F] relative shrink-0 -translate-x-1/2 -translate-y-1/2"
              style={{
                boxShadow:
                  '0 0 18px rgba(255, 90, 95, 0.88), inset 0 0 9px rgba(255, 90, 95, 0.4)',
                background: 'radial-gradient(circle, rgba(255,90,95,0.22) 0%, transparent 72%)',
              }}
            />
          </div>

          {/* C. Hero Solid Vibrant Cyan Dot */}
          <div
            className={`absolute w-0 h-0 anim-orbit-dot pointer-events-none transition-[opacity,transform] duration-220 ease-out ${
              isScrolled ? 'opacity-0 scale-115' : 'opacity-100 scale-100'
            }`}
            style={{
              transitionDelay: isScrolled ? '100ms' : '0ms',
              animationPlayState: isScrolled ? 'paused' : 'running',
            }}
          >
            <div
              className="w-5 h-5 sm:w-5 sm:h-5 md:w-6 md:h-6 lg:w-7 lg:h-7 rounded-full aspect-square bg-[#00E5FF] relative shrink-0 -translate-x-1/2 -translate-y-1/2"
              style={{
                boxShadow: '0 0 22px rgba(0, 229, 255, 0.95), 0 0 38px rgba(0, 229, 255, 0.55)',
              }}
            />
          </div>
        </div>

        {/* 2. Ar-jay's Cutout Portrait (Foreground layer at z-20) */}
        <div className="relative z-20 flex items-center justify-center pointer-events-auto">
          {children}
        </div>

        {/* 3. Subtle Outer-Margin Accents on Wide Desktop Only (hidden on mobile/laptop so they NEVER overlap buttons or cards!) */}
        {mounted &&
          createPortal(
            <div
              aria-hidden="true"
              className="fixed inset-0 pointer-events-none z-[14] hidden 2xl:block"
            >
              {/* Ball 1: Cyan Circular Ring */}
              <div
                className="absolute pointer-events-auto cursor-pointer group"
                style={{
                  transition: isFastScrolled
                    ? 'opacity 180ms ease-out'
                    : 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease-out, left 320ms cubic-bezier(0.16, 1, 0.3, 1), top 320ms cubic-bezier(0.16, 1, 0.3, 1)',
                  transitionDelay: isScrolled ? '0ms' : '80ms',
                  ...(isScrolled
                    ? {
                        left: isMobile ? '4px' : 'clamp(16px, 2.5vw, 40px)',
                        top: isMobile ? '32%' : '38%',
                        transform: 'translate3d(0, -50%, 0) scale(1)',
                        opacity: 0.45,
                      }
                    : {
                        left: startLeft,
                        top: startTop,
                        transform: 'translate3d(-50%, -50%, 0) scale(0.6)',
                        opacity: 0,
                        pointerEvents: 'none',
                      }),
                }}
                title="Playful Cyan Halo"
              >
                <div
                  className="anim-playful-bob-1"
                  style={{ animationPlayState: isScrolled ? 'running' : 'paused' }}
                >
                  <div
                    className="w-5 h-5 sm:w-11 sm:h-11 lg:w-14 lg:h-14 rounded-full aspect-square border-[2px] sm:border-[2.5px] border-[#22D3EE] group-hover:scale-125 transition-transform duration-300 relative shrink-0"
                    style={{
                      boxShadow:
                        '0 0 16px rgba(34, 211, 238, 0.88), inset 0 0 7px rgba(34, 211, 238, 0.36)',
                      background: 'radial-gradient(circle, rgba(34,211,238,0.2) 0%, transparent 72%)',
                    }}
                  />
                </div>
              </div>

              {/* Ball 2: Coral Circular Ring */}
              <div
                className="absolute pointer-events-auto cursor-pointer group"
                style={{
                  transition: isFastScrolled
                    ? 'opacity 180ms ease-out'
                    : 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease-out, right 320ms cubic-bezier(0.16, 1, 0.3, 1), top 320ms cubic-bezier(0.16, 1, 0.3, 1)',
                  transitionDelay: isScrolled ? '50ms' : '40ms',
                  ...(isScrolled
                    ? {
                        right: isMobile ? '4px' : 'clamp(16px, 2.5vw, 40px)',
                        top: isMobile ? '74%' : '64%',
                        transform: 'translate3d(0, -50%, 0) scale(1)',
                        opacity: 0.45,
                      }
                    : {
                        right: isMobile ? 'calc(100% - 72%)' : '50%',
                        top: startTop,
                        transform: 'translate3d(50%, -50%, 0) scale(0.6)',
                        opacity: 0,
                        pointerEvents: 'none',
                      }),
                }}
                title="Playful Coral Halo"
              >
                <div
                  className="anim-playful-bob-2"
                  style={{ animationPlayState: isScrolled ? 'running' : 'paused' }}
                >
                  <div
                    className="w-4.5 h-4.5 sm:w-9 sm:h-9 lg:w-12 lg:h-12 rounded-full aspect-square border-[2px] sm:border-[2.5px] border-[#FF5A5F] group-hover:scale-125 transition-transform duration-300 relative shrink-0"
                    style={{
                      boxShadow:
                        '0 0 15px rgba(255, 90, 95, 0.88), inset 0 0 7px rgba(255, 90, 95, 0.36)',
                      background: 'radial-gradient(circle, rgba(255,90,95,0.2) 0%, transparent 72%)',
                    }}
                  />
                </div>
              </div>

              {/* Ball 3: Cyan Circular Dot */}
              <div
                className="absolute pointer-events-auto cursor-pointer group"
                style={{
                  transition: isFastScrolled
                    ? 'opacity 180ms ease-out'
                    : 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease-out, right 320ms cubic-bezier(0.16, 1, 0.3, 1), top 320ms cubic-bezier(0.16, 1, 0.3, 1)',
                  transitionDelay: isScrolled ? '100ms' : '0ms',
                  ...(isScrolled
                    ? {
                        right: isMobile ? '6px' : 'clamp(20px, 3.2vw, 48px)',
                        top: isMobile ? '12%' : '20%',
                        transform: 'translate3d(0, -50%, 0) scale(1)',
                        opacity: 0.5,
                      }
                    : {
                        right: isMobile ? 'calc(100% - 72%)' : '50%',
                        top: startTop,
                        transform: 'translate3d(50%, -50%, 0) scale(0.6)',
                        opacity: 0,
                        pointerEvents: 'none',
                      }),
                }}
                title="Playful Cyan Orb"
              >
                <div
                  className="anim-playful-bob-3"
                  style={{ animationPlayState: isScrolled ? 'running' : 'paused' }}
                >
                  <div
                    className="w-3.5 h-3.5 sm:w-5.5 sm:h-5.5 lg:w-7 lg:h-7 rounded-full aspect-square bg-[#00E5FF] group-hover:scale-150 transition-transform duration-300 relative shrink-0"
                    style={{
                      boxShadow: '0 0 16px rgba(0, 229, 255, 0.95), 0 0 28px rgba(0, 229, 255, 0.55)',
                    }}
                  />
                </div>
              </div>
            </div>,
            document.body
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
        <div
          className="w-full h-full rounded-full border-[2.5px] border-[#22D3EE] anim-cyan-ring group-hover:scale-110 transition-transform duration-300"
          style={{
            boxShadow:
              '0 0 18px rgba(34, 211, 238, 0.55), inset 0 0 10px rgba(34, 211, 238, 0.28)',
          }}
        />
      </div>

      <div className="absolute top-4 right-16 w-10 h-10 pointer-events-none">
        <div
          className="w-full h-full rounded-full border-[2.5px] border-[#FF5A5F] anim-coral-ring group-hover:scale-115 transition-transform duration-300"
          style={{
            boxShadow:
              '0 0 16px rgba(255, 90, 95, 0.6), inset 0 0 9px rgba(255, 90, 95, 0.3)',
          }}
        />
      </div>

      <div className="absolute top-12 right-6 w-7 h-7 pointer-events-none">
        <div
          className="w-full h-full rounded-full bg-[#00E5FF] anim-cyan-dot group-hover:scale-125 transition-transform duration-300"
          style={{
            boxShadow:
              '0 0 20px rgba(0, 229, 255, 0.85), 0 0 36px rgba(0, 229, 255, 0.45)',
          }}
        />
      </div>
    </div>
  );
}
