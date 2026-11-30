'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface GeometricShapesProps {
  children?: React.ReactNode;
  className?: string;
}

interface OrbSpec {
  id: string;
  anchorY: number;
  speedRad: number;
  phase: number;
  tiltRatio: number;
  stagger: number;
  arcY: number;
  arcYMobile: number;
  bobSpeedX: number;
  bobSpeedY: number;
  bobAmpX: number;
  bobAmpY: number;
  side: 'left' | 'right';
  marginYDesktop: number;
  marginYMobile: number;
  marginScaleDesktop: number;
  marginScaleMobile: number;
  marginOpacityDesktop: number;
  marginOpacityMobile: number;
}

const ORB_SPECS: readonly OrbSpec[] = [
  {
    id: 'cyan-ring',
    anchorY: 0.56,
    speedRad: 0.56, // ~11.2s smooth planetary orbit
    phase: 0.55,
    tiltRatio: -0.18,
    stagger: 0.0,
    arcY: -32,
    arcYMobile: -10,
    bobSpeedX: 0.9,
    bobSpeedY: 1.15,
    bobAmpX: 5,
    bobAmpY: 9,
    side: 'left',
    marginYDesktop: 0.32,
    marginYMobile: 0.3,
    marginScaleDesktop: 0.88,
    marginScaleMobile: 0.72,
    marginOpacityDesktop: 0.78,
    marginOpacityMobile: 0.58,
  },
  {
    id: 'coral-ring',
    anchorY: 0.54,
    speedRad: -0.7, // ~9.0s counter-orbit
    phase: 2.35,
    tiltRatio: 0.22,
    stagger: 0.08,
    arcY: 28,
    arcYMobile: 12,
    bobSpeedX: 1.1,
    bobSpeedY: 0.95,
    bobAmpX: 6,
    bobAmpY: 8,
    side: 'right',
    marginYDesktop: 0.52,
    marginYMobile: 0.54,
    marginScaleDesktop: 0.9,
    marginScaleMobile: 0.74,
    marginOpacityDesktop: 0.78,
    marginOpacityMobile: 0.58,
  },
  {
    id: 'cyan-marble',
    anchorY: 0.6,
    speedRad: 0.9, // ~7.0s outer satellite marble
    phase: 4.05,
    tiltRatio: 0.14,
    stagger: 0.15,
    arcY: 40,
    arcYMobile: 16,
    bobSpeedX: 1.35,
    bobSpeedY: 1.25,
    bobAmpX: 4,
    bobAmpY: 8,
    side: 'left',
    marginYDesktop: 0.76,
    marginYMobile: 0.76,
    marginScaleDesktop: 0.96,
    marginScaleMobile: 0.84,
    marginOpacityDesktop: 0.88,
    marginOpacityMobile: 0.66,
  },
];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function getOrbitRadii(vw: number): readonly [readonly [number, number], readonly [number, number], readonly [number, number]] {
  if (vw >= 1280) {
    return [
      [196, 50],
      [170, 42],
      [210, 54],
    ];
  }
  if (vw >= 1024) {
    return [
      [164, 44],
      [140, 36],
      [178, 48],
    ];
  }
  if (vw >= 768) {
    return [
      [124, 34],
      [100, 28],
      [138, 38],
    ];
  }
  if (vw >= 640) {
    return [
      [112, 32],
      [90, 26],
      [124, 36],
    ];
  }
  return [
    [70, 20],
    [56, 16],
    [78, 22],
  ];
}

export default function GeometricShapes({ children, className = '' }: GeometricShapesProps) {
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const orbRefs = useRef<(HTMLDivElement | null)[]>([null, null, null]);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!children) return;
    setPortalTarget(document.getElementById('portfolio-stage') || document.body);
  }, [children]);

  useEffect(() => {
    if (!children || !portalTarget) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastTs = 0;
    let elapsed = 0;

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    // Locked mobile viewport height so Chrome/Safari URL bar hide/show NEVER shakes the balls
    let stableMobileVh = vh;

    // Mobile uses a clean hysteresis trigger (>18px fly to margins, <10px fly back to orbit)
    // decoupled from raw shaky touch scroll pixels & async compositor lag!
    let mobileTargetDocked = window.scrollY > 18;
    let mobileFlightP = mobileTargetDocked ? 1 : 0;

    // Desktop keeps the exact continuous scroll progress behavior already verified on PC/laptop
    const getDesktopScrollProgress = () => clamp01((window.scrollY - 8) / 260);
    let desktopTargetP = getDesktopScrollProgress();
    let desktopSmoothP = desktopTargetP;

    // Portrait anchors:
    // - Desktop tracks live portrait box while in Hero
    // - Mobile locks resting portrait box when at rest (scrollY <= 4) so async touch scroll NEVER vibrates the orbs!
    let heroCx = vw < 768 ? vw * 0.74 : vw * 0.5;
    let heroTop = vw < 768 ? 140 : 120;
    let heroH = vw < 768 ? 260 : 520;
    let mobileRestCx = heroCx;
    let mobileRestTop = heroTop;
    let mobileRestH = heroH;

    const sampleAnchor = (allowMobileUpdate: boolean) => {
      const el = anchorRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width > 20 && r.height > 20) {
        if (r.bottom > 40) {
          heroCx = r.left + r.width * 0.5;
          heroTop = r.top;
          heroH = r.height;
        }
        if (allowMobileUpdate && window.scrollY <= 4 && r.top > 20) {
          mobileRestCx = r.left + r.width * 0.5;
          mobileRestTop = r.top;
          mobileRestH = r.height;
        }
      }
    };

    const prevZ: string[] = ['', '', ''];

    const renderFrame = (now: number, force = false) => {
      if (!force && document.hidden) {
        lastTs = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = lastTs > 0 ? Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000)) : 0.016;
      lastTs = now;

      const isMobile = vw < 768;
      const isThemeFx = document.documentElement.classList.contains('theme-fx-active');

      if (!reducedMotion && !isThemeFx) {
        elapsed += dt;
      }

      let activeP: number;

      if (isMobile) {
        const sy = window.scrollY;
        if (!mobileTargetDocked && sy > 18) {
          mobileTargetDocked = true;
        } else if (mobileTargetDocked && sy < 10) {
          mobileTargetDocked = false;
        }

        const goal = mobileTargetDocked ? 1 : 0;
        if (reducedMotion || force) {
          mobileFlightP = goal;
        } else if (mobileFlightP !== goal) {
          // Pure time-based smooth flight (~0.56s) — 100% immune to touch jitter & scroll compositor lag!
          const step = dt / 0.56;
          if (goal > mobileFlightP) {
            mobileFlightP = Math.min(1, mobileFlightP + step);
          } else {
            mobileFlightP = Math.max(0, mobileFlightP - step);
          }
        }
        activeP = mobileFlightP;

        // Only sample mobile portrait anchor while cleanly resting at the very top (never mid-scroll!)
        if (force || (sy <= 4 && mobileFlightP === 0)) {
          sampleAnchor(true);
        }
      } else {
        desktopTargetP = getDesktopScrollProgress();
        if (reducedMotion || force) {
          desktopSmoothP = desktopTargetP;
        } else {
          const damping = 1 - Math.exp(-8.5 * dt);
          desktopSmoothP += (desktopTargetP - desktopSmoothP) * damping;
          if (Math.abs(desktopTargetP - desktopSmoothP) < 0.0005) {
            desktopSmoothP = desktopTargetP;
          }
        }
        activeP = desktopSmoothP;

        if (desktopSmoothP < 0.995 || force) {
          sampleAnchor(false);
        }
      }

      const radii = getOrbitRadii(vw);
      const desktopMarginX = Math.max(30, Math.min(58, vw * 0.032));
      const mobileMarginX = 18;
      const effectiveVh = isMobile ? stableMobileVh : vh;

      for (let i = 0; i < ORB_SPECS.length; i++) {
        const el = orbRefs.current[i];
        if (!el) continue;

        const spec = ORB_SPECS[i];
        const [rx, ry] = radii[i];

        // Staggered smoothstep flight curve so all 3 peel off orbit organically (never vanishing!)
        const stagger = isMobile ? spec.stagger * 0.7 : spec.stagger;
        const u = clamp01((activeP - stagger) / (1 - stagger));
        const e = u * u * (3 - 2 * u);

        // 1. Live 3D tilted elliptical planetary orbit around Ar-jay's chest/suit
        const theta = spec.phase + elapsed * spec.speedRad;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        const cxBase = isMobile ? mobileRestCx : heroCx;
        let anchorCy: number;
        if (isMobile) {
          // Rock-solid constant resting anchor on mobile -> ZERO async scroll vibration!
          anchorCy = mobileRestTop + mobileRestH * spec.anchorY;
        } else {
          const rawCy = heroTop + heroH * spec.anchorY;
          anchorCy = e > 0.02 ? Math.max(180, Math.min(effectiveVh * 0.68, rawCy)) : rawCy;
        }

        const orbitX = cxBase + cosT * rx;
        const orbitY = anchorCy + sinT * ry + cosT * ry * spec.tiltRatio;
        const depth01 = (sinT + 1) * 0.5;
        const orbitScale = 0.74 + 0.34 * depth01;
        const orbitOpacity = 0.8 + 0.2 * depth01;
        const isFront = sinT >= 0;

        // 2. Living floating side-margin destination (balanced around FloatingNavDock & BackToTop)
        const baseMarginX =
          spec.side === 'left'
            ? isMobile
              ? mobileMarginX
              : desktopMarginX + (i === 2 ? 6 : 0)
            : vw - (isMobile ? mobileMarginX : desktopMarginX);
        const baseMarginY = effectiveVh * (isMobile ? spec.marginYMobile : spec.marginYDesktop);

        // Gentle vertical-only drift on mobile (zero horizontal jitter against narrow edges)
        const bobWeight = e;
        const bobX = isMobile
          ? 0
          : Math.sin(elapsed * spec.bobSpeedX + spec.phase) * spec.bobAmpX * bobWeight;
        const bobY =
          Math.cos(elapsed * spec.bobSpeedY + spec.phase) *
          (isMobile ? spec.bobAmpY * 0.45 : spec.bobAmpY) *
          bobWeight;

        const marginX = baseMarginX + bobX;
        const marginY = baseMarginY + bobY;
        const marginScale = isMobile ? spec.marginScaleMobile : spec.marginScaleDesktop;
        const marginOpacity = isMobile ? spec.marginOpacityMobile : spec.marginOpacityDesktop;

        // 3. Continuous physical interpolation with graceful curved flight arc — ZERO vanishing!
        const arcOffsetY = Math.sin(e * Math.PI) * (isMobile ? spec.arcYMobile : spec.arcY);
        const x = orbitX + (marginX - orbitX) * e;
        const y = orbitY + (marginY - orbitY) * e + arcOffsetY;
        const scale = orbitScale + (marginScale - orbitScale) * e;
        const opacity = orbitOpacity + (marginOpacity - orbitOpacity) * e;

        // 4. True 3D front/back layering in Hero (25 over z-20 suit / 11 behind), safely behind z-20 cards when scrolled (11)
        const desiredZ = e < 0.25 && isFront ? '25' : '11';
        if (prevZ[i] !== desiredZ) {
          prevZ[i] = desiredZ;
          el.style.zIndex = desiredZ;
        }

        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
      }

      if (!force) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      renderFrame(now, false);
    };

    const onScroll = () => {
      if (reducedMotion) {
        renderFrame(performance.now(), true);
      }
    };

    const onResize = () => {
      const nextVw = window.innerWidth;
      const nextVh = window.innerHeight;
      const widthChanged = Math.abs(nextVw - vw) > 4;
      vw = nextVw;
      vh = nextVh;
      // Only update locked mobile height on real orientation/width change — ignore URL bar chrome slide!
      if (widthChanged || nextVw >= 768) {
        stableMobileVh = nextVh;
        sampleAnchor(true);
      }
      if (reducedMotion) {
        renderFrame(performance.now(), true);
      }
    };

    const onVisibility = () => {
      if (!document.hidden) {
        lastTs = performance.now();
      }
    };

    // Paint initial frame synchronously so orbs appear immediately in true orbit with zero flash from (0,0)
    renderFrame(performance.now(), true);
    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [children, portalTarget]);

  if (children) {
    return (
      <div
        ref={anchorRef}
        className={`relative flex items-center justify-center select-none ${className}`}
      >
        {/* Ar-jay's Cutout Portrait (Foreground layer at z-20 inside #hero's z-20 grid) */}
        <div className="relative z-20 flex items-center justify-center pointer-events-auto">
          {children}
        </div>

        {/* Single Unified Set of 3 Physical Orbs — Portaled directly into #portfolio-stage (NO wrapper z-index trap!)
            so the EXACT SAME 3 balls orbit in 3D around Ar-jay's suit (z-25 front / z-11 back) and physically
            glide across the screen to the left & right edges on scroll without ever vanishing! */}
        {portalTarget &&
          createPortal(
            <>
              {/* Orb 0: Cyan Glass Halo Ring */}
              <div
                ref={(el) => {
                  orbRefs.current[0] = el;
                }}
                aria-hidden="true"
                data-orb="cyan-ring"
                style={{
                  opacity: 0,
                  willChange: 'transform, opacity',
                  backfaceVisibility: 'hidden',
                  transformOrigin: '0 0',
                }}
                className="unified-floating-orb fixed top-0 left-0 w-0 h-0 pointer-events-none select-none"
              >
                <div className="orb-ring-cyan w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 lg:w-14 lg:h-14 rounded-full aspect-square border-[2px] sm:border-[2.5px] relative shrink-0 -translate-x-1/2 -translate-y-1/2" />
              </div>

              {/* Orb 1: Coral Glass Halo Ring */}
              <div
                ref={(el) => {
                  orbRefs.current[1] = el;
                }}
                aria-hidden="true"
                data-orb="coral-ring"
                style={{
                  opacity: 0,
                  willChange: 'transform, opacity',
                  backfaceVisibility: 'hidden',
                  transformOrigin: '0 0',
                }}
                className="unified-floating-orb fixed top-0 left-0 w-0 h-0 pointer-events-none select-none"
              >
                <div className="orb-ring-coral w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 lg:w-11 lg:h-11 rounded-full aspect-square border-[2px] sm:border-[2.5px] relative shrink-0 -translate-x-1/2 -translate-y-1/2" />
              </div>

              {/* Orb 2: 3D Glossy Cyan Crystal Marble */}
              <div
                ref={(el) => {
                  orbRefs.current[2] = el;
                }}
                aria-hidden="true"
                data-orb="cyan-marble"
                style={{
                  opacity: 0,
                  willChange: 'transform, opacity',
                  backfaceVisibility: 'hidden',
                  transformOrigin: '0 0',
                }}
                className="unified-floating-orb fixed top-0 left-0 w-0 h-0 pointer-events-none select-none"
              >
                <div className="orb-marble-cyan w-4 h-4 sm:w-5 sm:h-5 md:w-5.5 md:h-5.5 lg:w-6.5 lg:h-6.5 rounded-full aspect-square relative shrink-0 -translate-x-1/2 -translate-y-1/2" />
              </div>
            </>,
            portalTarget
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
