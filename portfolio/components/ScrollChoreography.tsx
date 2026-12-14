'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowUpRight,
  Award,
  Code2,
  Palette,
  Smartphone,
  Layers,
  CheckCircle2,
  ExternalLink,
  Eye,
} from 'lucide-react';
import type {
  PortfolioCertificate,
  PortfolioProject,
} from '../data/portfolioContent';

interface EditSampleItem {
  id: string;
  title: string;
  category: string;
  afterImage: string;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/* ============================================================================
   1. SMOOTH INERTIAL SCROLL CONTROLLER (Lenis-style 60fps desktop momentum)
   - Uses native window.scrollTo so position: sticky works 100% natively!
   - Auto-sleeps when settled (0% idle CPU).
   - Respects modals, scrollable inner containers, touchscreens & reduced motion.
   ============================================================================ */
export function SmoothScrollController({ paused = false }: { paused?: boolean }) {
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (reducedMotion || isCoarsePointer) return;

    const root = document.documentElement;
    root.classList.add('inertial-scroll-active');

    let targetY = window.scrollY;
    let currentY = window.scrollY;
    let lastProgrammaticY = window.scrollY;
    let lastProgrammaticAt = 0;
    let rafId: number | null = null;

    const maxScrollY = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const writeScrollY = (y: number) => {
      lastProgrammaticY = y;
      lastProgrammaticAt = performance.now();
      window.scrollTo(0, y);
    };

    const tick = () => {
      rafId = null;
      if (pausedRef.current) {
        stopLoop();
        return;
      }

      const max = maxScrollY();
      if (targetY > max) targetY = max;
      if (targetY < 0) targetY = 0;

      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.35) {
        currentY = targetY;
        writeScrollY(currentY);
        return;
      }

      // Silky buttery deceleration curve matching high-end creative portfolios
      currentY += diff * 0.1;
      writeScrollY(currentY);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const hasScrollableAncestor = (el: HTMLElement | null, deltaY: number): boolean => {
      let node = el;
      while (node && node !== document.body && node !== document.documentElement) {
        const style = window.getComputedStyle(node);
        const overflowY = style.overflowY;
        if (
          (overflowY === 'auto' || overflowY === 'scroll') &&
          node.scrollHeight > node.clientHeight + 2
        ) {
          const atTop = node.scrollTop <= 0 && deltaY < 0;
          const atBottom =
            node.scrollTop + node.clientHeight >= node.scrollHeight - 1 && deltaY > 0;
          if (!atTop && !atBottom) return true;
        }
        node = node.parentElement;
      }
      return false;
    };

    const handleWheel = (e: WheelEvent) => {
      if (pausedRef.current || e.ctrlKey || e.metaKey) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2) return;
      if (hasScrollableAncestor(e.target as HTMLElement | null, e.deltaY)) return;

      e.preventDefault();

      // Normalize wheel delta across mouse wheels & trackpads
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 36;
      else if (e.deltaMode === 2) delta *= window.innerHeight * 0.85;

      // Sync if external scroll occurred while sleeping
      if (rafId === null) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }

      targetY = Math.max(0, Math.min(maxScrollY(), targetY + delta * 1.05));
      startLoop();
    };

    // Sync target ONLY when user drags scrollbar, presses keyboard, or jumps externally
    const handleNativeScroll = () => {
      const now = performance.now();
      if (
        rafId !== null &&
        now - lastProgrammaticAt < 80 &&
        Math.abs(window.scrollY - lastProgrammaticY) < 120
      ) {
        return;
      }
      if (now - lastProgrammaticAt < 50 && Math.abs(window.scrollY - lastProgrammaticY) <= 4) {
        return;
      }
      currentY = window.scrollY;
      targetY = window.scrollY;
    };

    // Smooth inertial glide when clicking internal #anchor links
    const handleAnchorClick = (e: MouseEvent) => {
      if (pausedRef.current) return;
      const anchor = (e.target as HTMLElement | null)?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const targetEl = document.querySelector(hash);
      if (!targetEl) return;

      e.preventDefault();
      currentY = window.scrollY;
      const rect = targetEl.getBoundingClientRect();
      targetY = Math.max(0, Math.min(maxScrollY(), window.scrollY + rect.top - 16));
      startLoop();
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', hash);
      }
    };

    const handleResize = () => {
      const max = maxScrollY();
      if (targetY > max) targetY = max;
      if (currentY > max) currentY = max;
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('scroll', handleNativeScroll, { passive: true });
    document.addEventListener('click', handleAnchorClick);
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      stopLoop();
      root.classList.remove('inertial-scroll-active');
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('scroll', handleNativeScroll);
      document.removeEventListener('click', handleAnchorClick);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return null;
}

/* ============================================================================
   2. TWO-ROW OPPOSITE-DIRECTION SHOWCASE (60/120fps Mobile GPU + Desktop Scroll)
   - Uses lightweight 640px WebP thumbnails (~15x lighter VRAM!) while preserving
     full-resolution originals for Certificate Preview Modal & Case Studies.
   - Mobile / Touch (<768px or coarse pointer): pure CSS hardware-composited
     opposing marquee (0% JS scroll listeners, auto-paused off-screen via IO!).
   - Desktop (>=768px fine pointer): zero-layout-thrash scroll-linked glide
     (caches geometry on resize — never calls getBoundingClientRect per frame!).
   ============================================================================ */
interface WorkTile {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  href: string;
}

const THUMB_BASENAMES = new Set([
  'jhes-cafe',
  'eduscholar-mobile',
  'kusina',
  'sole-surgeon',
  'eduscholar',
  'simp_digital_transformation',
  'cisco_cybersecurity',
  'dict_blockchain_transparency',
  'dict_cybersecurity',
  'aidev_fundamentals',
  'bcp_marketing_me',
  'bcp_laravel_webinar',
  'bcp_research_seminar',
  'concentrix_anthem_cct',
  'clean-after',
  'restore-after',
  'leather-after',
  'sole-tread-after',
  'essential-clean-after',
]);

function toShowcaseThumb(src: string): string {
  const clean = src.split('?')[0];
  const file = clean.split('/').pop() || '';
  const stem = file.replace(/\.[^.]+$/, '');
  if (THUMB_BASENAMES.has(stem)) {
    return `/images/thumbs/${stem}.webp`;
  }
  return src;
}

export function DualScrollMarquee({
  certificates,
  projects,
  edits,
  isLight,
  onSelectCertificate,
}: {
  certificates: PortfolioCertificate[];
  projects: PortfolioProject[];
  edits: EditSampleItem[];
  isLight: boolean;
  onSelectCertificate: (cert: PortfolioCertificate) => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const row1Ref = useRef<HTMLDivElement | null>(null);
  const row2Ref = useRef<HTMLDivElement | null>(null);
  const [isMobileGpuMode, setIsMobileGpuMode] = useState(false);

  const workItems: WorkTile[] = [
    ...projects.map((p) => ({
      id: `proj-${p.id}`,
      title: p.title,
      subtitle: p.status,
      image: p.image,
      href: p.caseStudyUrl,
    })),
    ...edits.slice(0, 3).map((e) => ({
      id: `edit-${e.id}`,
      title: e.title,
      subtitle: e.category,
      image: e.afterImage,
      href: '#edits',
    })),
  ];

  // Mobile pure-CSS loop requires exact 2x duplication so -50% wraps seamlessly with 0 jump;
  // Desktop scroll-linked glide only needs minimal extra tail cards for ultrawide monitors.
  const certTrack = isMobileGpuMode
    ? [...certificates, ...certificates]
    : [...certificates, ...certificates.slice(0, 3)];
  const workTrack = isMobileGpuMode
    ? [...workItems, ...workItems]
    : [...workItems, ...workItems.slice(0, 4)];

  useEffect(() => {
    const checkMobileMode = () => {
      const mobile =
        window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
      setIsMobileGpuMode(mobile);
    };
    checkMobileMode();
    window.addEventListener('resize', checkMobileMode, { passive: true });
    return () => window.removeEventListener('resize', checkMobileMode);
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const r1 = row1Ref.current;
    const r2 = row2Ref.current;
    if (!wrap || !r1 || !r2) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      wrap.setAttribute('data-inview', 'false');
      return;
    }

    // MOBILE / TOUCH MODE: 100% hardware-composited CSS animation, zero JS scroll listeners!
    // Auto-pauses when scrolled off-screen via IntersectionObserver (0% idle mobile GPU!).
    if (isMobileGpuMode) {
      r1.style.transform = '';
      r2.style.transform = '';
      wrap.setAttribute('data-inview', 'true');
      const mobileObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries[0]?.isIntersecting ?? false;
          wrap.setAttribute('data-inview', visible ? 'true' : 'false');
        },
        { rootMargin: '140px 0px' }
      );
      mobileObserver.observe(wrap);
      return () => {
        mobileObserver.disconnect();
      };
    }

    // DESKTOP MODE: Zero-layout-thrash scroll-linked opposite-direction glide!
    let rafId: number | null = null;
    let isNear = true;
    let cachedTop = 0;
    let cachedHeight = 420;
    let cachedVh = window.innerHeight || 900;

    const measure = () => {
      const rect = wrap.getBoundingClientRect();
      cachedTop = rect.top + window.scrollY;
      cachedHeight = rect.height || 420;
      cachedVh = window.innerHeight || 900;
    };

    const update = () => {
      rafId = null;
      const rectTop = cachedTop - window.scrollY;
      const progress = clamp01((cachedVh - rectTop) / (cachedVh + cachedHeight));
      const travel = 440;

      // Row 1 (Certificates) glides LEFT, Row 2 (Works) glides RIGHT
      const x1 = -24 - progress * travel;
      const x2 = -travel - 24 + progress * travel;

      r1.style.transform = `translate3d(${x1.toFixed(1)}px, 0, 0)`;
      r2.style.transform = `translate3d(${x2.toFixed(1)}px, 0, 0)`;
    };

    const schedule = () => {
      if (!isNear || rafId !== null) return;
      rafId = window.requestAnimationFrame(update);
    };

    const handleResize = () => {
      measure();
      schedule();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isNear = entries[0]?.isIntersecting ?? false;
        if (isNear) {
          measure();
          schedule();
        }
      },
      { rootMargin: '250px 0px' }
    );
    observer.observe(wrap);

    measure();
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', handleResize);
    };
  }, [isMobileGpuMode]);

  return (
    <div
      ref={wrapRef}
      data-inview="true"
      aria-label="Scroll-linked certificates and works showcase"
      style={{ contain: 'layout paint' }}
      className={`showcase-marquee-wrap relative z-20 w-full py-7 sm:py-11 overflow-hidden space-y-5 sm:space-y-8 border-y ${
        isLight ? 'border-indigo-300/45 bg-white/25' : 'border-white/8'
      }`}
    >
      {/* Edge soft fades */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-8 sm:w-28 bg-gradient-to-r ${
          isLight ? 'from-[#DCE5F4] to-transparent' : 'from-[#06070D] to-transparent'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-8 sm:w-28 bg-gradient-to-l ${
          isLight ? 'from-[#DCE5F4] to-transparent' : 'from-[#06070D] to-transparent'
        }`}
      />

      {/* UPPER ROW: VERIFIED CERTIFICATES & CREDENTIALS */}
      <div className="space-y-2.5 sm:space-y-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <Award className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span
              className={`text-[9.5px] sm:text-[11px] font-mono font-bold uppercase tracking-[0.12em] sm:tracking-[0.2em] truncate ${
                isLight ? 'text-slate-700' : 'text-zinc-300'
              }`}
            >
              01 · Verified Certificates &amp; Credentials
            </span>
          </div>
          <a
            href="#certificates"
            className={`text-[9.5px] sm:text-[10.5px] font-mono uppercase tracking-[0.12em] sm:tracking-[0.16em] whitespace-nowrap shrink-0 transition-colors ${
              isLight ? 'text-indigo-700 hover:text-indigo-900' : 'text-sky-400 hover:text-white'
            }`}
          >
            View All ({certificates.length}) →
          </a>
        </div>

        <div
          ref={row1Ref}
          onContextMenu={(e) => e.preventDefault()}
          className={`cert-protected flex flex-nowrap items-center ${
            isMobileGpuMode
              ? 'dual-mobile-marquee-left gap-3 pr-3'
              : 'gap-3.5 sm:gap-5 will-change-transform'
          }`}
        >
          {certTrack.map((cert, idx) => (
            <button
              key={`cert-row-${cert.id}-${idx}`}
              type="button"
              onClick={() => onSelectCertificate(cert)}
              aria-label={`Preview certificate: ${cert.title}`}
              style={{ contain: 'layout paint style' }}
              className={`group relative block text-left w-[232px] h-[146px] sm:w-[320px] sm:h-[196px] lg:w-[360px] lg:h-[214px] rounded-2xl sm:rounded-[20px] overflow-hidden shrink-0 border transition-colors duration-200 sm:transition-transform sm:duration-300 sm:hover:-translate-y-1 cursor-pointer ${
                isLight
                  ? 'bg-white border-slate-200/95 sm:shadow-sm hover:border-indigo-400'
                  : 'bg-[#0C1020] border-white/12 sm:shadow-xl hover:border-indigo-400/70'
              }`}
            >
              <img
                src={toShowcaseThumb(cert.image)}
                alt={cert.title}
                loading="eager"
                decoding="async"
                width={360}
                height={214}
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover object-top sm:group-hover:scale-[1.03] sm:transition-transform sm:duration-500 pointer-events-none"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#06070D]/92 via-[#06070D]/28 to-transparent pointer-events-none" />
              <div className="absolute inset-x-3 sm:inset-x-3.5 bottom-2.5 sm:bottom-3 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <span className="block text-[9px] sm:text-[9.5px] font-mono uppercase tracking-wider text-sky-300 truncate">
                    {cert.badge} · {cert.date}
                  </span>
                  <span className="block font-display font-bold text-xs sm:text-[13px] text-white truncate">
                    {cert.title}
                  </span>
                </div>
                <span className="w-6 h-6 rounded-full bg-black/55 flex items-center justify-center text-white shrink-0 group-hover:bg-indigo-500 transition-colors">
                  <Eye className="w-3 h-3" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* LOWER ROW: FEATURED WORKS & VISUAL EDITS */}
      <div className="space-y-2.5 sm:space-y-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <Layers className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span
              className={`text-[9.5px] sm:text-[11px] font-mono font-bold uppercase tracking-[0.12em] sm:tracking-[0.2em] truncate ${
                isLight ? 'text-slate-700' : 'text-zinc-300'
              }`}
            >
              02 · Featured Works &amp; Visual Edits
            </span>
          </div>
          <a
            href="#projects"
            className={`text-[9.5px] sm:text-[10.5px] font-mono uppercase tracking-[0.12em] sm:tracking-[0.16em] whitespace-nowrap shrink-0 transition-colors ${
              isLight ? 'text-indigo-700 hover:text-indigo-900' : 'text-sky-400 hover:text-white'
            }`}
          >
            Explore Works →
          </a>
        </div>

        <div
          ref={row2Ref}
          className={`flex flex-nowrap items-center ${
            isMobileGpuMode
              ? 'dual-mobile-marquee-right gap-3 pr-3'
              : 'gap-3.5 sm:gap-5 will-change-transform'
          }`}
        >
          {workTrack.map((tile, idx) => (
            <Link
              key={`${tile.id}-${idx}`}
              href={tile.href}
              style={{ contain: 'layout paint style' }}
              className={`group relative block w-[232px] h-[146px] sm:w-[320px] sm:h-[196px] lg:w-[360px] lg:h-[214px] rounded-2xl sm:rounded-[20px] overflow-hidden shrink-0 border transition-colors duration-200 sm:transition-transform sm:duration-300 sm:hover:-translate-y-1 ${
                isLight
                  ? 'border-slate-200/95 sm:shadow-sm hover:border-indigo-400'
                  : 'border-white/12 sm:shadow-xl hover:border-sky-400/70'
              }`}
            >
              <img
                src={toShowcaseThumb(tile.image)}
                alt={tile.title}
                loading="eager"
                decoding="async"
                width={360}
                height={214}
                className="absolute inset-0 h-full w-full object-cover sm:group-hover:scale-105 sm:transition-transform sm:duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#06070D]/92 via-[#06070D]/25 to-transparent pointer-events-none" />
              <div className="absolute inset-x-3 sm:inset-x-3.5 bottom-2.5 sm:bottom-3 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <span className="block text-[9px] sm:text-[9.5px] font-mono uppercase tracking-wider text-sky-300 truncate">
                    {tile.subtitle}
                  </span>
                  <span className="block font-display font-bold text-xs sm:text-[13px] text-white truncate">
                    {tile.title}
                  </span>
                </div>
                <span className="w-6 h-6 rounded-full bg-black/55 flex items-center justify-center text-white shrink-0 group-hover:bg-blue-500 transition-colors">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. ABOUT ME — STICKY SCROLL STAGE + WORD-BY-WORD SCROLL ILLUMINATION
   - Exact match to t_098 & t_103:
     * Sticky full-viewport dark/light statement that gets covered by the rising
       SERVICES curtain sheet!
     * Words progressively illuminate from opacity 0.2 -> 1.0 as you scroll!
     * 4 floating iridescent corner glass objects drift with scroll parallax!
   ============================================================================ */
const ABOUT_STATEMENT_WORDS =
  'Building production web applications, mobile PWAs, and clean visual media from Metro Manila. Combining full-stack engineering with Next.js, TypeScript, and Python FastAPI, user-centered UI/UX design, commercial photo/video editing, and certified corporate client support at Teleperformance & Concentrix — let’s build something remarkable together.'.split(
    ' '
  );

export function AboutScrollReveal({
  isLight,
  onOpenContact,
}: {
  isLight: boolean;
  onOpenContact: () => void;
}) {
  const outerRef = useRef<HTMLElement | null>(null);
  const badgeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;

    const prevOpacities = new Array<string>(ABOUT_STATEMENT_WORDS.length).fill('');
    const applyWordOpacity = (p: number) => {
      const len = ABOUT_STATEMENT_WORDS.length;
      for (let idx = 0; idx < len; idx++) {
        const span = wordRefs.current[idx];
        if (!span) continue;
        const wordThreshold = idx / len;
        const localOpacity = clamp01((p - wordThreshold * 0.82) / 0.16);
        const opStr = (0.2 + localOpacity * 0.8).toFixed(2);
        if (prevOpacities[idx] !== opStr) {
          prevOpacities[idx] = opStr;
          span.style.opacity = opStr;
        }
      }
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      applyWordOpacity(1);
      return;
    }

    let rafId: number | null = null;
    let isNear = false;
    let cachedTop = 0;
    let cachedHeight = 900;
    let cachedVh = window.innerHeight || 900;
    let isDesktopWidth = window.innerWidth >= 768;

    const measure = () => {
      const rect = outer.getBoundingClientRect();
      cachedTop = rect.top + window.scrollY;
      cachedHeight = rect.height || 900;
      cachedVh = window.innerHeight || 900;
      isDesktopWidth = window.innerWidth >= 768;
    };

    const update = () => {
      rafId = null;
      const rectTop = cachedTop - window.scrollY;
      const scrollable = Math.max(1, cachedHeight - cachedVh * 0.72);
      const raw = (cachedVh * 0.28 - rectTop) / scrollable;
      const p = clamp01(raw);

      // Direct DOM opacity writes ONLY for words whose opacity actually changed!
      applyWordOpacity(p);

      // Corner glass badges are md:flex (hidden on phones), so skip GPU writes on mobile!
      if (isDesktopWidth) {
        const shifts = [-46, -64, 52, 38];
        badgeRefs.current.forEach((el, idx) => {
          if (!el) return;
          const dy = (p - 0.5) * shifts[idx];
          const rot = (p - 0.5) * (idx % 2 === 0 ? 14 : -14);
          el.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
        });
      }
    };

    const schedule = () => {
      if (!isNear || rafId !== null) return;
      rafId = window.requestAnimationFrame(update);
    };

    const handleResize = () => {
      measure();
      schedule();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isNear = entries[0]?.isIntersecting ?? false;
        if (isNear) {
          measure();
          schedule();
        }
      },
      { rootMargin: '250px 0px' }
    );
    observer.observe(outer);

    measure();
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const cornerTokens = [
    {
      icon: Code2,
      label: 'FULL-STACK',
      pos: 'top-12 left-4 sm:top-16 sm:left-10 lg:left-16',
    },
    {
      icon: Layers,
      label: 'SYSTEMS',
      pos: 'top-14 right-4 sm:top-20 sm:right-10 lg:right-16',
    },
    {
      icon: Palette,
      label: 'UI & MEDIA',
      pos: 'bottom-16 left-5 sm:bottom-20 sm:left-14 lg:left-24',
    },
    {
      icon: Smartphone,
      label: 'MOBILE PWA',
      pos: 'bottom-14 right-5 sm:bottom-20 sm:right-14 lg:right-24',
    },
  ];

  return (
    <section
      id="about"
      ref={outerRef}
      className="relative z-20 w-full min-h-[125vh] sm:min-h-[145vh] pb-16 sm:pb-24"
    >
      {/* Sticky full-viewport centerpiece that stays pinned while SERVICES sheet rises over it! */}
      <div className="sticky top-0 min-h-[88vh] sm:min-h-screen flex items-center justify-center px-4 sm:px-8 lg:px-12 py-20 overflow-hidden">
        {/* 4 Refined Minimal Glass Corner Parallax Tiles */}
        {cornerTokens.map((tok, idx) => {
          const Icon = tok.icon;
          return (
            <div
              key={tok.label}
              ref={(el) => {
                badgeRefs.current[idx] = el;
              }}
              aria-hidden="true"
              className={`pointer-events-none hidden md:flex absolute ${tok.pos} w-16 h-16 lg:w-[74px] lg:h-[74px] rounded-2xl border flex-col items-center justify-center gap-1 will-change-transform ${
                isLight
                  ? 'bg-white/95 border-slate-200/90 text-slate-700 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.12)]'
                  : 'bg-[#0C1020]/90 border-white/12 text-zinc-200 shadow-[0_16px_38px_-14px_rgba(0,0,0,0.75)]'
              }`}
            >
              <Icon className="w-5 h-5 lg:w-6 lg:h-6 text-indigo-400" />
              <span className="text-[7.5px] font-mono font-bold tracking-[0.16em] opacity-75">
                {tok.label}
              </span>
            </div>
          );
        })}

        {/* Centered Editorial Statement */}
        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6 sm:space-y-8">
          <span className="inline-block text-[11px] font-mono font-bold uppercase tracking-[0.26em] text-indigo-400">
            Introduction &amp; Philosophy
          </span>

          <h2 className="font-display text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold uppercase tracking-[-0.04em] leading-none">
            ABOUT <span className="ip-gradient-text">ME</span>
          </h2>

          {/* Word-by-word Scroll Illumination Paragraph (zero-re-render ref-driven opacity!) */}
          <p className="font-display text-lg sm:text-2xl md:text-[26px] font-medium leading-[1.55] tracking-[-0.01em] max-w-2xl mx-auto">
            {ABOUT_STATEMENT_WORDS.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                ref={(el) => {
                  wordRefs.current[idx] = el;
                }}
                style={{ opacity: idx < 10 ? 1 : 0.25 }}
                className={`inline-block mr-[0.28em] ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                {word}
              </span>
            ))}
          </p>

          <div className="pt-2 flex items-center justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={onOpenContact}
              className="px-7 py-3 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-display font-bold text-xs sm:text-sm uppercase tracking-[0.14em] shadow-[0_12px_32px_-10px_rgba(79,70,229,0.65)] hover:brightness-110 active:scale-95 transition-all cursor-pointer"
            >
              Contact Me
            </button>
            <a
              href="#experience"
              className={`px-6 py-3 rounded-full border font-display font-semibold text-xs sm:text-sm uppercase tracking-[0.12em] transition-all ${
                isLight
                  ? 'bg-white border-indigo-200 text-slate-800 hover:border-indigo-400'
                  : 'bg-white/[0.04] border-white/15 text-zinc-200 hover:border-violet-400/60 hover:text-white'
              }`}
            >
              Full Track Record ↓
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   4. SCROLL-SYNCED SERVICE ROW (Exact match to t_108 -> t_114 -> t_120!)
   - Illuminates smoothly from muted (opacity 0.28, slight Y shift) to razor-sharp
     focus as each service enters the center reading zone of the viewport!
   ============================================================================ */
export function ScrollFocusServiceRow({
  num,
  subtitle,
  title,
  description,
  capabilities,
}: {
  num: string;
  subtitle: string;
  title: string;
  description: string;
  capabilities: string[];
}) {
  const rowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let rafId: number | null = null;
    let isNear = false;

    const update = () => {
      rafId = null;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      // Smooth focus ramp: enters from bottom (0.26) -> hits 1.0 by 70% of viewport!
      const enterProgress = clamp01((vh * 1.0 - rect.top) / (vh * 0.3));
      const opacity = 0.26 + enterProgress * 0.74;
      const ty = (1 - enterProgress) * 24;
      const sc = 0.978 + enterProgress * 0.022;

      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
    };

    const schedule = () => {
      if (!isNear || rafId !== null) return;
      rafId = window.requestAnimationFrame(update);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isNear = entries[0]?.isIntersecting ?? false;
        if (isNear) schedule();
      },
      { rootMargin: '160px 0px' }
    );
    observer.observe(el);

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <div
      ref={rowRef}
      className="group py-8 sm:py-11 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start transition-all hover:bg-white/80 hover:shadow-[0_14px_34px_-18px_rgba(30,41,89,0.2)] -mx-3 px-3 sm:-mx-5 sm:px-5 rounded-2xl will-change-transform"
    >
      <div className="md:col-span-2 flex items-center gap-3">
        <span className="ip-number-gradient font-display text-5xl sm:text-6xl lg:text-[68px] font-bold tracking-tight leading-none tabular-nums">
          {num}
        </span>
      </div>

      <div className="md:col-span-6 space-y-2">
        <span className="text-[10.5px] font-mono font-bold uppercase tracking-[0.16em] text-indigo-600">
          {subtitle}
        </span>
        <h3 className="font-display text-xl sm:text-2xl lg:text-[26px] font-bold uppercase tracking-tight text-[#0F172A] group-hover:text-indigo-700 transition-colors">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-xl">{description}</p>
      </div>

      <div className="md:col-span-4 flex flex-wrap gap-1.5 md:justify-end pt-1">
        {capabilities.map((cap) => (
          <span
            key={cap}
            className="px-3 py-1 rounded-full bg-indigo-50/90 group-hover:bg-white border border-indigo-200/80 text-[11px] font-semibold text-indigo-900"
          >
            {cap}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   5. STACKED STICKY PROJECT DECK CARDS (Exact match to t_135 -> t_152!!)
   - Each card sticks near top (`top: 76px + i * 16px`), and as the NEXT card
     slides directly OVER IT, the covered card scales smoothly down (1 -> 0.92)
     leaving crisp stacked rounded deck borders peeking cleanly at the top!
   ============================================================================ */
export function StickyProjectStack({
  projects,
  isLight,
  onQuickPreview,
}: {
  projects: PortfolioProject[];
  isLight: boolean;
  onQuickPreview: (proj: PortfolioProject) => void;
}) {
  const stackRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let rafId: number | null = null;
    let isNear = true;

    const update = () => {
      rafId = null;
      const vh = window.innerHeight || 900;
      const total = projects.length;

      for (let i = 0; i < total; i++) {
        const card = cardRefs.current[i];
        if (!card) continue;

        const nextSlot = slotRefs.current[i + 1];
        if (!nextSlot) {
          card.style.transform = 'scale(1) translate3d(0, 0, 0)';
          card.style.opacity = '1';
          continue;
        }

        const nextRect = nextSlot.getBoundingClientRect();
        // Progress 0 -> 1 as the NEXT card rises from bottom of screen to cover this sticky card
        const coverProgress = clamp01((vh - nextRect.top) / (vh * 0.78));
        // Also accumulate slight extra depth if multiple cards above have already stacked
        let extraDepth = 0;
        for (let j = i + 2; j < total; j++) {
          const farSlot = slotRefs.current[j];
          if (!farSlot) break;
          const farRect = farSlot.getBoundingClientRect();
          extraDepth += clamp01((vh - farRect.top) / (vh * 0.85)) * 0.025;
        }

        const scale = Math.max(0.88, 1 - coverProgress * 0.045 - extraDepth);
        const liftY = -(coverProgress * 12 + extraDepth * 140);
        const opacity = Math.max(0.74, 1 - coverProgress * 0.14 - extraDepth * 1.4);

        // Pure GPU compositor transform + opacity (ZERO expensive CSS filter: brightness() repaints!)
        card.style.transform = `translate3d(0, ${liftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        card.style.opacity = opacity.toFixed(3);
      }
    };

    const schedule = () => {
      if (!isNear || rafId !== null) return;
      rafId = window.requestAnimationFrame(update);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isNear = entries[0]?.isIntersecting ?? false;
        if (isNear) schedule();
      },
      { rootMargin: '300px 0px' }
    );
    observer.observe(stack);

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [projects]);

  return (
    <div ref={stackRef} className="relative space-y-10 sm:space-y-14 lg:space-y-20 pb-8">
      {projects.map((project, idx) => {
        const stickyTopPx = 74 + idx * 14;
        return (
          <div
            key={project.id}
            ref={(el) => {
              slotRefs.current[idx] = el;
            }}
            style={{ top: `${stickyTopPx}px`, zIndex: 10 + idx }}
            className="sticky"
          >
            <div
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className={`origin-top rounded-[28px] sm:rounded-[34px] border-[1.5px] p-5 sm:p-7 lg:p-9 transition-shadow duration-300 will-change-transform ${
                isLight
                  ? 'bg-white border-indigo-200/95 shadow-[0_24px_70px_-20px_rgba(15,23,42,0.16)]'
                  : 'bg-[#090C18] border-white/22 shadow-[0_28px_90px_-20px_rgba(0,0,0,0.92),0_0_0_1px_rgba(99,102,241,0.14)]'
              }`}
            >
              {/* Top Video-Matched Card Header Bar: Giant Gradient Index | Title | Pill Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-white/10">
                <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                  <span className="ip-number-gradient font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-none tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-sky-400 font-bold">
                        {project.role}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold uppercase tracking-wider bg-emerald-500/12 text-emerald-400 border border-emerald-400/25">
                        {project.status}
                      </span>
                    </div>
                    <h3
                      className={`font-display text-lg sm:text-2xl lg:text-[28px] font-bold uppercase tracking-tight leading-tight mt-0.5 truncate ${
                        isLight ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {project.title}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {project.link && project.link !== '#' && (
                    <a
                      href={project.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-[11px] font-display font-bold uppercase tracking-[0.1em] transition-all ${
                        isLight
                          ? 'bg-slate-50 border-slate-300 text-slate-900 hover:border-indigo-500 hover:text-indigo-700'
                          : 'bg-transparent border-white/30 text-white hover:border-sky-400 hover:bg-white/[0.06]'
                      }`}
                    >
                      <span>Live Project</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <Link
                    href={project.caseStudyUrl}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white text-[11px] font-display font-bold uppercase tracking-[0.1em] shadow-md hover:brightness-110 active:scale-95 transition-all"
                  >
                    <span>Case Study</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Bento Body Grid: Website Screenshot FIRST (Mobile Top / Desktop Left) | Project Details & Stack */}
              <div className="pt-5 sm:pt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center">
                {/* Visual First: Large Crisp Interactive Website Screenshot */}
                <div className="lg:col-span-7 order-1">
                  <div
                    onClick={() => onQuickPreview(project)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onQuickPreview(project);
                      }
                    }}
                    aria-label={`Quick preview ${project.title}`}
                    className={`group relative aspect-[16/10] w-full rounded-2xl sm:rounded-[24px] overflow-hidden border cursor-pointer ${
                      isLight ? 'border-slate-200 bg-slate-100' : 'border-white/14 bg-black'
                    }`}
                  >
                    <Image
                      src={project.image}
                      alt={`${project.title} live interface`}
                      fill
                      loading="lazy"
                      sizes="(max-width: 1024px) 100vw, 56vw"
                      className="object-cover object-top group-hover:scale-[1.035] transition-transform duration-500"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-end p-4">
                      <span className="project-preview-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/80 text-white text-[11px] font-semibold border border-white/20">
                        <Eye className="w-3.5 h-3.5 text-sky-400" />
                        <span>Quick Preview</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Project Info, Highlights & Tech Stack */}
                <div className="lg:col-span-5 order-2 space-y-4">
                  <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-indigo-400 font-semibold">
                    {project.type}
                  </p>

                  <p
                    className={`text-xs sm:text-sm leading-relaxed ${
                      isLight ? 'text-slate-600' : 'text-zinc-300/90'
                    }`}
                  >
                    {project.description}
                  </p>

                  <ul className="space-y-1.5 pt-1">
                    {project.highlights.map((h) => (
                      <li
                        key={h}
                        className={`flex items-start gap-2 text-xs ${
                          isLight ? 'text-slate-700' : 'text-zinc-300'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-violet-400 shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-mono font-medium border ${
                          isLight
                            ? 'bg-indigo-50/90 border-indigo-200/90 text-indigo-900'
                            : 'bg-white/[0.04] border-white/10 text-zinc-300'
                        }`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
