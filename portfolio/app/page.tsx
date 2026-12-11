'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Menu,
  X,
  ExternalLink,
  Award,
  Code2,
  Palette,
  Database,
  Terminal,
  Sparkles,
  CheckCircle2,
  Mail,
  Send,
  Eye,
  Loader2,
  AlertCircle,
  Briefcase,
  GraduationCap,
  Trophy,
  Calendar,
  SlidersHorizontal,
  Lock,
  ShieldCheck,
  Sun,
  Moon,
  Monitor,
  Volume2,
  VolumeX,
  Layers,
  MapPin,
} from 'lucide-react';
import InteractivePortrait from '../components/InteractivePortrait';
import SmokeAtmosphere from '../components/SmokeAtmosphere';
import BeforeAfterEditCard from '../components/BeforeAfterEditCard';
import BackToTop from '../components/BackToTop';
import FloatingNavDock from '../components/FloatingNavDock';
import CyberAtmosphere from '../components/CyberAtmosphere';
import CyberCursor from '../components/CyberCursor';
import ScrollProgressBar from '../components/ScrollProgressBar';
import SystemBootIntro from '../components/SystemBootIntro';
import ThemeTransitionOverlay, {
  type ThemeTransitionRequest,
} from '../components/ThemeTransitionOverlay';
import VoiceIntroButton from '../components/VoiceIntroButton';
import {
  playSmokeWindTransitionSound,
  playThunderTransitionSound,
  preloadThemeSounds,
} from '../lib/themeSoundFx';
import { MagneticWrap, TiltCard, AnimatedTimeline } from '../components/InteractiveMotion';
import {
  PORTFOLIO_SERVICES,
  PORTFOLIO_PROJECTS,
  PORTFOLIO_CERTIFICATES,
  WORK_EXPERIENCE,
  EDUCATION_HISTORY,
  ACHIEVEMENTS,
  EDIT_CATEGORIES,
  EDIT_SAMPLES,
  SKILL_CATEGORIES,
  type PortfolioCertificate,
  type PortfolioProject,
} from '../data/portfolioContent';

type ThemePref = 'dark' | 'light' | 'system';

const SKILL_ICONS: Record<string, React.ReactNode> = {
  frontend: <Code2 className="w-5 h-5" />,
  backend: <Terminal className="w-5 h-5" />,
  database: <Database className="w-5 h-5" />,
  design: <Palette className="w-5 h-5" />,
  tools: <Layers className="w-5 h-5" />,
};

export default function PortfolioPage() {
  const [themePreference, setThemePreference] = useState<ThemePref>('dark');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [activeThemeTransition, setActiveThemeTransition] =
    useState<ThemeTransitionRequest | null>(null);
  const isTransitionLockedRef = useRef<boolean>(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'ALL' | 'WEB' | 'PWA'>('ALL');
  const [activeEditCategory, setActiveEditCategory] = useState<string>('All');
  const [activeSkillFilter, setActiveSkillFilter] = useState<string>('all');
  const [selectedCertificate, setSelectedCertificate] = useState<PortfolioCertificate | null>(null);
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);

  const themeTransitionTimerRef = useRef<number | null>(null);

  const resolveEffectiveTheme = useCallback((pref: ThemePref): 'dark' | 'light' => {
    if (pref === 'light' || pref === 'dark') return pref;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'dark';
  }, []);

  const applyThemeTokens = useCallback((nextTheme: 'light' | 'dark', smooth = true) => {
    const root = document.documentElement;
    if (themeTransitionTimerRef.current !== null) {
      window.clearTimeout(themeTransitionTimerRef.current);
      themeTransitionTimerRef.current = null;
    }

    if (smooth) {
      root.classList.add('theme-transitioning');
    } else {
      root.classList.remove('theme-transitioning');
    }

    if (nextTheme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
    setTheme(nextTheme);

    if (smooth) {
      themeTransitionTimerRef.current = window.setTimeout(() => {
        root.classList.remove('theme-transitioning');
        themeTransitionTimerRef.current = null;
      }, 420);
    }
  }, []);

  // Load saved theme preference (dark / light / system) & watch OS preference when set to 'system'
  useEffect(() => {
    try {
      const savedSfx = localStorage.getItem('arjay-portfolio-sfx');
      if (savedSfx === 'off') setSoundEnabled(false);

      const savedPref = localStorage.getItem('arjay-portfolio-theme') as ThemePref | null;
      if (savedPref === 'light' || savedPref === 'dark' || savedPref === 'system') {
        setThemePreference(savedPref);
        applyThemeTokens(resolveEffectiveTheme(savedPref), false);
      }
    } catch {}

    preloadThemeSounds();

    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onSystemThemeChange = () => {
      try {
        if (localStorage.getItem('arjay-portfolio-theme') === 'system') {
          applyThemeTokens(mq.matches ? 'light' : 'dark', true);
        }
      } catch {}
    };
    mq.addEventListener?.('change', onSystemThemeChange);

    return () => {
      mq.removeEventListener?.('change', onSystemThemeChange);
      if (themeTransitionTimerRef.current !== null) {
        window.clearTimeout(themeTransitionTimerRef.current);
      }
      document.documentElement.classList.remove('theme-fx-active', 'theme-transitioning');
    };
  }, [applyThemeTokens, resolveEffectiveTheme]);

  const handleThemeTransitionComplete = useCallback(() => {
    isTransitionLockedRef.current = false;
    setActiveThemeTransition(null);
    document.documentElement.classList.remove('theme-fx-active');
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('arjay-portfolio-sfx', next ? 'on' : 'off');
      } catch {}
      return next;
    });
  }, []);

  const triggerVisualThemeSwitch = useCallback(
    (nextPref: ThemePref, e?: React.MouseEvent<HTMLButtonElement>) => {
      if (isTransitionLockedRef.current) return;

      setThemePreference(nextPref);
      try {
        localStorage.setItem('arjay-portfolio-theme', nextPref);
      } catch {}

      const nextEffective = resolveEffectiveTheme(nextPref);
      if (nextEffective === theme) {
        return;
      }

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        applyThemeTokens(nextEffective, false);
        return;
      }

      if (soundEnabled) {
        if (nextEffective === 'light') {
          playThunderTransitionSound();
        } else {
          playSmokeWindTransitionSound();
        }
      }

      let originX = window.innerWidth * 0.84;
      let originY = 40;
      if (e?.currentTarget) {
        const rect = e.currentTarget.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          originX = rect.left + rect.width * 0.5;
          originY = rect.top + rect.height * 0.5;
        }
      }

      isTransitionLockedRef.current = true;
      document.documentElement.classList.add('theme-fx-active');
      setActiveThemeTransition({
        id: Date.now(),
        direction: nextEffective === 'light' ? 'to-light' : 'to-dark',
        originX,
        originY,
      });
    },
    [theme, soundEnabled, applyThemeTokens, resolveEffectiveTheme]
  );

  const toggleTheme = useCallback(
    (e?: React.MouseEvent<HTMLButtonElement>) => {
      const nextPref: ThemePref = theme === 'dark' ? 'light' : 'dark';
      triggerVisualThemeSwitch(nextPref, e);
    },
    [theme, triggerVisualThemeSwitch]
  );

  // Horizontal Certificates Carousel & Anti-Capture Shield state & refs
  const pageRootRef = useRef<HTMLDivElement | null>(null);
  const certSectionRef = useRef<HTMLElement | null>(null);
  const certSliderRef = useRef<HTMLDivElement | null>(null);
  const certCardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const certScrollRafRef = useRef<number | null>(null);
  const certHoverTimerRef = useRef<number | null>(null);
  const certShieldTimerRef = useRef<number | null>(null);
  const [activeCertIndex, setActiveCertIndex] = useState(0);
  const [canScrollCertPrev, setCanScrollCertPrev] = useState(false);
  const [canScrollCertNext, setCanScrollCertNext] = useState(true);
  const [isCertShielded, setIsCertShielded] = useState(false);
  const [certShieldReason, setCertShieldReason] = useState<'capture' | 'blur' | null>(null);
  const [hoveredCert, setHoveredCert] = useState<{
    cert: PortfolioCertificate;
    side: 'left' | 'right';
    top: number;
  } | null>(null);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactStatus, setContactStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [contactError, setContactError] = useState('');

  const closeChatModal = () => {
    setIsChatModalOpen(false);
    if (contactStatus === 'sent' || contactStatus === 'error') {
      setContactStatus('idle');
      setContactError('');
    }
  };

  const GMAIL_COMPOSE_URL =
    'https://mail.google.com/mail/?view=cm&fs=1&to=tabanginarjay@gmail.com&su=Portfolio%20Inquiry%20for%20Ar-jay%20Tabangin';

  const buildGmailComposeHref = () => {
    const hasDetails = contactName.trim() || contactEmail.trim() || contactMessage.trim();
    if (!hasDetails) return GMAIL_COMPOSE_URL;
    const subject = encodeURIComponent(
      `Portfolio Inquiry from ${contactName.trim() || 'Website Visitor'}`
    );
    const body = encodeURIComponent(
      `Name: ${contactName.trim()}\nEmail: ${contactEmail.trim()}\n\nMessage:\n${contactMessage.trim()}`
    );
    return `https://mail.google.com/mail/?view=cm&fs=1&to=tabanginarjay@gmail.com&su=${subject}&body=${body}`;
  };

  const handleContactSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) return;

    setContactStatus('sending');
    setContactError('');

    try {
      const response = await fetch('https://formsubmit.co/ajax/tabanginarjay@gmail.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: contactName.trim(),
          email: contactEmail.trim(),
          message: contactMessage.trim(),
          _subject: `New Portfolio Message from ${contactName.trim()}`,
          _replyto: contactEmail.trim(),
          _template: 'table',
          _captcha: 'false',
        }),
      });

      const data = await response.json().catch(() => null);
      if (response.ok && (data?.success === 'true' || data?.success === true)) {
        setContactStatus('sent');
        setContactName('');
        setContactEmail('');
        setContactMessage('');
      } else {
        throw new Error(data?.message || 'Unable to deliver message right now.');
      }
    } catch (err) {
      setContactStatus('error');
      setContactError(
        err instanceof Error
          ? err.message
          : 'Could not send directly right now. Use the quick Gmail button below.'
      );
    }
  };

  const syncCertSliderState = useCallback(() => {
    const slider = certSliderRef.current;
    if (!slider) return;
    const maxScroll = Math.max(0, slider.scrollWidth - slider.clientWidth);
    const currentLeft = slider.scrollLeft;

    setCanScrollCertPrev(currentLeft > 6);
    setCanScrollCertNext(currentLeft < maxScroll - 6);

    if (maxScroll > 0 && currentLeft >= maxScroll - 8) {
      setActiveCertIndex(PORTFOLIO_CERTIFICATES.length - 1);
      return;
    }

    const padLeft = parseFloat(window.getComputedStyle(slider).paddingLeft) || 0;
    let closestIdx = 0;
    let minDiff = Infinity;
    certCardRefs.current.forEach((card, idx) => {
      if (!card) return;
      const targetLeft = Math.max(0, card.offsetLeft - padLeft);
      const diff = Math.abs(targetLeft - currentLeft);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = idx;
      }
    });
    setActiveCertIndex(closestIdx);
  }, []);

  const openCertCopyRequest = useCallback((certTitle: string) => {
    setSelectedCertificate(null);
    setContactStatus('idle');
    setContactError('');
    setContactMessage(
      `Hi Ar-jay, I would like to request an official verified copy of your certificate: "${certTitle}".`
    );
    setIsChatModalOpen(true);
  }, []);

  const handleCertScroll = useCallback(() => {
    setHoveredCert(null);
    if (certScrollRafRef.current !== null) return;
    certScrollRafRef.current = window.requestAnimationFrame(() => {
      certScrollRafRef.current = null;
      syncCertSliderState();
    });
  }, [syncCertSliderState]);

  const clearCertHover = useCallback(() => {
    if (certHoverTimerRef.current !== null) {
      window.clearTimeout(certHoverTimerRef.current);
      certHoverTimerRef.current = null;
    }
    setHoveredCert(null);
  }, []);

  const handleCertHoverStart = useCallback((cert: PortfolioCertificate, cardEl: HTMLElement) => {
    if (typeof window === 'undefined') return;
    if (
      window.innerWidth < 1024 ||
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
      return;
    }
    if (certHoverTimerRef.current !== null) window.clearTimeout(certHoverTimerRef.current);

    const rect = cardEl.getBoundingClientRect();
    const cardCenterX = rect.left + rect.width / 2;
    const side: 'left' | 'right' = cardCenterX < window.innerWidth / 2 ? 'right' : 'left';
    const estimatedHeight = 560;
    const idealTop = rect.top + rect.height / 2 - estimatedHeight / 2;
    const maxTop = Math.max(20, window.innerHeight - estimatedHeight - 20);
    const clampedTop = Math.max(20, Math.min(idealTop, maxTop));

    certHoverTimerRef.current = window.setTimeout(() => {
      setHoveredCert({ cert, side, top: Math.round(clampedTop) });
    }, 85);
  }, []);

  const handleCertHoverEnd = useCallback(() => {
    if (certHoverTimerRef.current !== null) {
      window.clearTimeout(certHoverTimerRef.current);
      certHoverTimerRef.current = null;
    }
    certHoverTimerRef.current = window.setTimeout(() => {
      setHoveredCert(null);
    }, 55);
  }, []);

  useEffect(() => {
    if (!hoveredCert) return;
    const dismissOnScroll = () => setHoveredCert(null);
    window.addEventListener('scroll', dismissOnScroll, { passive: true });
    return () => window.removeEventListener('scroll', dismissOnScroll);
  }, [hoveredCert]);

  // Anti-Screenshot & Screen-Capture Blackout Shield (preserved from original portfolio)
  useEffect(() => {
    const isProtectingCerts = () => Boolean(selectedCertificate || hoveredCert);

    const triggerCaptureShield = (durationMs = 2800) => {
      setHoveredCert(null);
      setCertShieldReason('capture');
      setIsCertShielded(true);
      if (certShieldTimerRef.current !== null) window.clearTimeout(certShieldTimerRef.current);
      certShieldTimerRef.current = window.setTimeout(() => {
        setIsCertShielded(false);
        setCertShieldReason(null);
        certShieldTimerRef.current = null;
      }, durationMs);
    };

    const handleKeyCapture = (e: KeyboardEvent) => {
      if (!isProtectingCerts()) return;
      const key = e.key?.toLowerCase() || '';
      const isPrintScreen = e.key === 'PrintScreen' || e.code === 'PrintScreen';
      const isMetaShiftCombo = e.metaKey && e.shiftKey;
      const isWinSnipping = (e.metaKey || e.ctrlKey) && e.shiftKey && key === 's';
      const isPrintOrSave = (e.ctrlKey || e.metaKey) && (key === 'p' || key === 's' || key === 'u');
      const isDevTools =
        e.key === 'F12' || ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(key));

      if (isPrintScreen || isMetaShiftCombo || isWinSnipping || isPrintOrSave || isDevTools) {
        e.preventDefault();
        e.stopPropagation();
        triggerCaptureShield();
        if (isPrintScreen && navigator.clipboard?.writeText) {
          navigator.clipboard.writeText('').catch(() => {});
        }
      }
    };

    const handleMultiTouchGuard = (e: TouchEvent) => {
      if (e.touches.length >= 3 && isProtectingCerts()) {
        triggerCaptureShield(2400);
      }
    };

    const handleWindowBlur = () => {
      if (!isProtectingCerts()) return;
      setHoveredCert(null);
      setCertShieldReason('blur');
      setIsCertShielded(true);
    };

    const handleWindowFocus = () => {
      setIsCertShielded(false);
      setCertShieldReason((prev) => (prev === 'blur' ? null : prev));
    };

    const handleVisibilityChange = () => {
      if (document.hidden && isProtectingCerts()) {
        setHoveredCert(null);
        setCertShieldReason('blur');
        setIsCertShielded(true);
      } else if (!document.hidden) {
        setIsCertShielded(false);
        setCertShieldReason(null);
      }
    };

    window.addEventListener('keydown', handleKeyCapture, true);
    window.addEventListener('keyup', handleKeyCapture, true);
    window.addEventListener('touchstart', handleMultiTouchGuard, { passive: true });
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('keydown', handleKeyCapture, true);
      window.removeEventListener('keyup', handleKeyCapture, true);
      window.removeEventListener('touchstart', handleMultiTouchGuard);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (certShieldTimerRef.current !== null) window.clearTimeout(certShieldTimerRef.current);
    };
  }, [selectedCertificate, hoveredCert]);

  // Smooth scroll-reveal observer
  useEffect(() => {
    const root = pageRootRef.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const targets = Array.from(
      root.querySelectorAll<HTMLElement>('[data-reveal]:not([data-revealed="true"])')
    );
    if (targets.length === 0) return;

    const revealElement = (el: HTMLElement, immediate = false) => {
      el.setAttribute('data-revealed', 'true');
      if (immediate) {
        el.setAttribute('data-reveal-done', 'true');
        return;
      }
      const rawDelay = el.style.getPropertyValue('--reveal-delay').trim();
      const delayMs = rawDelay.endsWith('ms') ? parseFloat(rawDelay) || 0 : 0;
      window.setTimeout(() => {
        el.setAttribute('data-reveal-done', 'true');
      }, delayMs + 800);
    };

    const viewportCutoff = window.innerHeight * 0.94;
    const pending: HTMLElement[] = [];
    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < viewportCutoff && rect.bottom > 0) {
        revealElement(el, true);
      } else {
        pending.push(el);
      }
    });

    root.classList.add('js-reveal-active');
    if (pending.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          revealElement(el, false);
          observer.unobserve(el);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
    );

    pending.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeTab, activeEditCategory, activeSkillFilter]);

  const scrollToCertIndex = useCallback((idx: number) => {
    const slider = certSliderRef.current;
    const card = certCardRefs.current[idx];
    if (!slider || !card) return;
    const padLeft = parseFloat(window.getComputedStyle(slider).paddingLeft) || 0;
    const maxScroll = Math.max(0, slider.scrollWidth - slider.clientWidth);
    const targetLeft = Math.min(Math.max(0, card.offsetLeft - padLeft), maxScroll);
    slider.scrollTo({ left: targetLeft, behavior: 'smooth' });
    setActiveCertIndex(idx);
  }, []);

  const scrollCertBy = useCallback((direction: -1 | 1) => {
    const slider = certSliderRef.current;
    if (!slider) return;
    const padLeft = parseFloat(window.getComputedStyle(slider).paddingLeft) || 0;
    const maxScroll = Math.max(0, slider.scrollWidth - slider.clientWidth);
    const currentLeft = slider.scrollLeft;

    const positions = certCardRefs.current
      .map((card) => (card ? Math.max(0, Math.round(card.offsetLeft - padLeft)) : null))
      .filter((pos): pos is number => pos !== null);

    if (direction === 1) {
      const nextPos = positions.find((pos) => pos > currentLeft + 16);
      slider.scrollTo({
        left: nextPos !== undefined ? Math.min(nextPos, maxScroll) : maxScroll,
        behavior: 'smooth',
      });
    } else {
      const prevCandidates = positions.filter((pos) => pos < currentLeft - 16);
      slider.scrollTo({
        left: prevCandidates.length > 0 ? prevCandidates[prevCandidates.length - 1] : 0,
        behavior: 'smooth',
      });
    }
  }, []);

  useEffect(() => {
    syncCertSliderState();
    const handleResize = () => syncCertSliderState();
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      if (certScrollRafRef.current !== null) window.cancelAnimationFrame(certScrollRafRef.current);
      if (certHoverTimerRef.current !== null) window.clearTimeout(certHoverTimerRef.current);
    };
  }, [syncCertSliderState]);

  const filteredProjects =
    activeTab === 'ALL'
      ? PORTFOLIO_PROJECTS
      : PORTFOLIO_PROJECTS.filter((p) => p.category === activeTab);

  const filteredEdits =
    activeEditCategory === 'All'
      ? EDIT_SAMPLES
      : EDIT_SAMPLES.filter((e) => e.category === activeEditCategory);

  const filteredSkillCategories =
    activeSkillFilter === 'all'
      ? SKILL_CATEGORIES
      : SKILL_CATEGORIES.filter((c) => c.id === activeSkillFilter);

  const isLight = theme === 'light';

  const navLinks = [
    { href: '#hero', label: 'Home', num: '01' },
    { href: '#services', label: 'Services', num: '02' },
    { href: '#projects', label: 'Projects', num: '03' },
    { href: '#experience', label: 'About & Experience', num: '04' },
    { href: '#skills', label: 'Skills', num: '05' },
    { href: '#certificates', label: 'Certificates', num: '06' },
    { href: '#edits', label: 'Edit Samples', num: '07' },
    { href: '#contact', label: 'Contact', num: '08' },
  ];

  return (
    <div
      id="portfolio-stage"
      ref={pageRootRef}
      className={`relative isolate min-h-screen overflow-x-clip selection:bg-violet-500/30 selection:text-sky-200 ${
        isLight
          ? 'light-theme bg-[#F4F6FB] text-[#0F172A]'
          : 'bg-[#06070D] text-white'
      }`}
    >
      {/* Brief Developer Boot Sequence */}
      <SystemBootIntro />

      {/* Background-Only Theme Transition Layer (strictly z-[12] BEHIND all content at z-20+) */}
      <ThemeTransitionOverlay
        transition={activeThemeTransition}
        onCommitTheme={applyThemeTokens}
        onComplete={handleThemeTransitionComplete}
      />

      {/* Top GPU Scroll Progress Bar */}
      <ScrollProgressBar />

      {/* Scroll-Following Quick Dock */}
      <FloatingNavDock
        theme={theme}
        themePreference={themePreference}
        soundEnabled={soundEnabled}
        isMenuOpen={isMenuOpen}
        isOverlayOpen={
          isChatModalOpen || Boolean(selectedCertificate) || Boolean(selectedProject)
        }
        isThemeBusy={Boolean(activeThemeTransition)}
        onToggleTheme={toggleTheme}
        onToggleSound={toggleSound}
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
      />

      {/* Electric Blue & Violet Ambient Atmosphere (strictly z-[1] behind content) */}
      <CyberAtmosphere />

      {/* Smooth Desktop Interactive Cursor */}
      <CyberCursor />

      {/* ========================================================================= */}
      {/* 1. EDITORIAL FUTURISTIC TOP NAVIGATION BAR (Inspired by Video 1)          */}
      {/* ========================================================================= */}
      <header className="hero-anim-down relative z-50 w-full max-w-7xl mx-auto pt-[max(0.85rem,env(safe-area-inset-top))] pb-3 px-4 sm:px-8 lg:px-12 sm:py-5 flex items-center justify-between gap-4">
        <a
          href="#hero"
          className="group flex items-center gap-3 shrink-0"
          aria-label="Ar-jay Tabangin Home"
        >
          <span
            className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center p-1.5 transition-all duration-300 ${
              isLight
                ? 'bg-white border border-indigo-200 shadow-sm group-hover:border-violet-400'
                : 'bg-[#0C1020] border border-indigo-400/25 shadow-[0_0_24px_rgba(99,102,241,0.2)] group-hover:border-violet-400/70'
            }`}
          >
            <Image
              src={isLight ? '/images/arjay-logo-dark.png' : '/images/arjay-logo.png'}
              alt="Ar-jay AJ Monogram Logo"
              width={36}
              height={36}
              priority
              unoptimized
              className="w-full h-full object-contain group-hover:scale-105 transition-transform"
            />
          </span>
          <div className="hidden sm:block leading-tight">
            <span className="font-display font-bold text-sm tracking-wide block">
              ARJAY TABANGIN
            </span>
            <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-indigo-400">
              Interactive Portfolio
            </span>
          </div>
        </a>

        {/* Clean Center Desktop Nav (Inspired by Video 1's spread top navigation) */}
        <nav
          aria-label="Primary navigation"
          className={`hidden lg:flex items-center gap-1 px-2 py-1.5 rounded-full backdrop-blur-md border ${
            isLight
              ? 'bg-white/80 border-slate-200/90 shadow-xs'
              : 'bg-white/[0.04] border-white/10'
          }`}
        >
          {[
            { href: '#hero', label: 'HOME' },
            { href: '#services', label: 'SERVICES' },
            { href: '#projects', label: 'PROJECTS' },
            { href: '#experience', label: 'ABOUT' },
            { href: '#skills', label: 'SKILLS' },
            { href: '#certificates', label: 'CERTIFICATES' },
            { href: '#contact', label: 'CONTACT' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-display font-semibold tracking-[0.14em] transition-all ${
                isLight
                  ? 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50'
                  : 'text-zinc-300 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right Controls: Sound FX, 3-Way Theme Switcher (Dark / Light / System), Menu */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Mute transition sound effects' : 'Enable transition sound effects'}
            title={soundEnabled ? 'Transition SFX: On' : 'Transition SFX: Muted'}
            className={`flex items-center justify-center w-9 h-9 rounded-full border transition-all cursor-pointer ${
              isLight
                ? 'bg-white border-slate-200 text-slate-600 hover:border-indigo-400 hover:text-indigo-600'
                : 'bg-white/[0.04] border-white/12 text-zinc-300 hover:border-sky-400/50 hover:text-white'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-sky-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
            )}
          </button>

          {/* 3-State Theme Selector Pill: Dark / Light / System */}
          <div
            role="group"
            aria-label="Theme preference"
            className={`hidden sm:inline-flex items-center p-1 rounded-full border ${
              isLight
                ? 'bg-white border-slate-200 shadow-xs'
                : 'bg-white/[0.04] border-white/12'
            }`}
          >
            {(
              [
                { id: 'dark', icon: Moon, label: 'Dark' },
                { id: 'light', icon: Sun, label: 'Light' },
                { id: 'system', icon: Monitor, label: 'Auto' },
              ] as const
            ).map(({ id, icon: Icon, label }) => {
              const active = themePreference === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={(e) => triggerVisualThemeSwitch(id, e)}
                  aria-pressed={active}
                  title={`Theme: ${label}`}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm'
                      : isLight
                        ? 'text-slate-600 hover:text-slate-900'
                        : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span className="hidden md:inline">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Mobile compact theme button */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className={`sm:hidden flex items-center justify-center w-9 h-9 rounded-full border cursor-pointer ${
              isLight
                ? 'bg-white border-slate-200 text-indigo-600'
                : 'bg-white/[0.04] border-white/12 text-amber-300'
            }`}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle navigation drawer"
            className={`flex items-center justify-center w-9 h-9 rounded-full border transition-all cursor-pointer ${
              isLight
                ? 'bg-white border-slate-200 text-slate-800 hover:border-indigo-400'
                : 'bg-white/[0.04] border-white/12 text-white hover:border-violet-400/60'
            }`}
          >
            {isMenuOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
          </button>
        </div>
      </header>

      {/* Slide-out Navigation Drawer */}
      <div
        className={`fixed inset-0 z-50 transition-opacity duration-300 ${
          isMenuOpen ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible'
        }`}
        aria-hidden={!isMenuOpen}
      >
        <div
          className={`absolute inset-0 bg-black/75 ${isMenuOpen ? 'backdrop-blur-md' : ''}`}
          onClick={() => setIsMenuOpen(false)}
        />
        <div
          className={`absolute top-0 right-0 bottom-0 w-full max-w-[330px] sm:max-w-[360px] bg-[#090B14]/96 border-l border-indigo-500/20 shadow-2xl p-6 flex flex-col justify-between transition-transform duration-300 ease-out transform ${
            isMenuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-8 h-8 rounded-xl border flex items-center justify-center p-1 ${
                  isLight ? 'bg-white border-indigo-200' : 'bg-[#0F1324] border-indigo-400/25'
                }`}
              >
                <Image
                  src={isLight ? '/images/arjay-logo-dark.png' : '/images/arjay-logo.png'}
                  alt="Ar-jay Monogram"
                  width={24}
                  height={24}
                  unoptimized
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <span className="text-xs font-bold text-white block">Ar-jay Tabangin</span>
                <span className="text-[10px] text-indigo-300 font-mono">Interactive Portfolio</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsMenuOpen(false)}
              aria-label="Close navigation"
              className="p-2 rounded-xl bg-white/5 text-zinc-400 hover:text-white border border-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex flex-col space-y-2 my-auto py-4 overflow-y-auto">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setIsMenuOpen(false)}
                className="group flex items-center justify-between py-2 px-2 rounded-xl text-sm font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.05] transition-all"
              >
                <span className="flex items-center gap-3">
                  <span className="text-[10px] font-mono text-indigo-400">{item.num}</span>
                  <span>{item.label}</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-sky-400 group-hover:translate-x-1 transition-all" />
              </a>
            ))}

            {/* 3-Way Appearance Switcher in Drawer */}
            <div className="mt-3 p-3 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                Theme Preference
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'dark', label: 'Dark', icon: Moon },
                    { id: 'light', label: 'Light', icon: Sun },
                    { id: 'system', label: 'Device', icon: Monitor },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={(e) => triggerVisualThemeSwitch(id, e)}
                    className={`py-1.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      themePreference === id
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                        : 'bg-white/[0.05] text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                setIsChatModalOpen(true);
              }}
              className="w-full mt-2 py-3 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white text-xs font-bold shadow-lg shadow-indigo-950/60 hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Mail className="w-4 h-4" />
              <span>Direct Consultation</span>
            </button>
          </nav>

          <div className="pt-4 border-t border-white/10 space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Available for IT Internship &amp; Junior Dev Roles</span>
            </div>
            <a
              href="mailto:tabanginarjay@gmail.com"
              className="text-[11px] text-zinc-400 hover:text-white font-mono block"
            >
              tabanginarjay@gmail.com
            </a>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. HERO SECTION — GIANT EDITORIAL DISPLAY + INTERACTIVE PORTRAIT STAGE    */}
      {/* ========================================================================= */}
      <section
        id="hero"
        className="relative z-20 w-full pt-4 sm:pt-6 lg:pt-8 pb-10 sm:pb-14 overflow-x-clip"
      >
        {/* Full-bleed Subtle Atmospheric Smoke Layer strictly behind Hero content */}
        <SmokeAtmosphere />

        {/* Subtle Ambient Electric Blue / Violet Studio Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-[900px] max-w-[115vw] h-[460px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(59,130,246,0.16)_0%,rgba(139,92,246,0.12)_45%,transparent_72%)]"
        />

        <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 flex flex-col items-center">
          {/* Availability & Role Eyebrow */}
          <div className="hero-anim-up mb-3 sm:mb-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border backdrop-blur-md text-[11px] sm:text-xs font-semibold bg-emerald-500/10 border-emerald-400/30 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Available for IT Internship &amp; Junior Dev Roles</span>
          </div>

          {/* GIANT FUTURISTIC DISPLAY WORDMARK (Inspired by Video 1's "HI, I'M ...") */}
          <h1
            className="ip-hero-wordmark hero-anim-up font-display font-bold uppercase text-center tracking-[-0.04em] leading-[0.94] text-[44px] min-[390px]:text-[52px] sm:text-[74px] md:text-[92px] lg:text-[116px] xl:text-[132px] select-none"
          >
            HI, I&apos;M <span className="ip-gradient-text">ARJAY</span>
          </h1>

          {/* 3-Column Editorial Hero Stage: Left Intro | Center Interactive Portrait | Right CTAs & Vision */}
          <div className="w-full mt-5 sm:mt-7 lg:-mt-4 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-6 items-center">
            {/* LEFT COLUMN: Professional Identity, Voice Intro & Socials */}
            <div className="lg:col-span-4 order-2 lg:order-1 space-y-5 text-center lg:text-left">
              <div className="space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-indigo-400 font-bold">
                  Ar-jay Tabangin · Metro Manila, PH
                </p>
                <p
                  className={`font-display text-lg sm:text-xl font-bold leading-snug ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  Full-Stack Web Engineering &amp; User-Centered Design
                </p>
                <p
                  className={`text-xs sm:text-sm leading-relaxed max-w-md mx-auto lg:mx-0 ${
                    isLight ? 'text-slate-600' : 'text-zinc-400'
                  }`}
                >
                  Freelance Photo &amp; Video Editor &bull; Certified Customer Service Professional.
                  Blending full-stack web &amp; mobile engineering, visual storytelling, and proven corporate client support into dependable digital experiences.
                </p>
              </div>

              {/* Voice Intro Pill + Social Icons */}
              <div className="flex flex-col items-center lg:items-start gap-4">
                <MagneticWrap maxOffset={4}>
                  <VoiceIntroButton />
                </MagneticWrap>

                <div className="flex items-center gap-3.5 flex-wrap justify-center lg:justify-start">
                  <a
                    href="https://github.com/tabanginarjay-sketch"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub"
                    className={`p-2 rounded-full border transition-all hover:-translate-y-0.5 ${
                      isLight
                        ? 'bg-white border-slate-200 text-slate-700 hover:border-indigo-400 hover:text-indigo-600'
                        : 'bg-white/[0.04] border-white/12 text-zinc-300 hover:border-sky-400/60 hover:text-white'
                    }`}
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                      />
                    </svg>
                  </a>
                  <a
                    href="https://www.linkedin.com/in/jay-t-a6bb1a217"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-all hover:-translate-y-0.5 ${
                      isLight
                        ? 'bg-white border-slate-200 text-slate-700 hover:border-blue-400'
                        : 'bg-white/[0.04] border-white/12 text-zinc-300 hover:border-blue-400/60 hover:text-white'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-[#0A66C2] text-white text-[9px] font-bold flex items-center justify-center">
                      in
                    </span>
                    <span>LinkedIn</span>
                  </a>
                  <a
                    href="https://www.facebook.com/share/1CstVHcQAw/?mibextid=wwXIfr"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className={`p-2 rounded-full border transition-all hover:-translate-y-0.5 ${
                      isLight
                        ? 'bg-white border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-600'
                        : 'bg-white/[0.04] border-white/12 text-zinc-300 hover:border-blue-400/60 hover:text-white'
                    }`}
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                  </a>
                  <a
                    href="https://www.instagram.com/jay.fowp?jplx=YjY0dzk2dzMycG9r&utm_source=qr"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className={`p-2 rounded-full border transition-all hover:-translate-y-0.5 ${
                      isLight
                        ? 'bg-white border-slate-200 text-slate-700 hover:border-violet-400 hover:text-violet-600'
                        : 'bg-white/[0.04] border-white/12 text-zinc-300 hover:border-fuchsia-400/60 hover:text-white'
                    }`}
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>

            {/* CENTER COLUMN: INTERACTIVE MULTI-EXPRESSION PORTRAIT (MAIN FEATURE!) */}
            <div className="lg:col-span-4 order-1 lg:order-2 flex justify-center">
              <InteractivePortrait theme={theme} />
            </div>

            {/* RIGHT COLUMN: Primary CTAs, CV Download & Quick Highlights */}
            <div className="lg:col-span-4 order-3 space-y-5 text-center lg:text-right flex flex-col items-center lg:items-end">
              <div className="space-y-2 max-w-sm">
                <span className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-violet-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  Profile &amp; Vision
                </span>
                <h2
                  className={`font-display text-xl sm:text-2xl font-bold leading-snug ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  Engineering Functional, User-Centered Products
                </h2>
                <p
                  className={`text-xs sm:text-sm leading-relaxed ${
                    isLight ? 'text-slate-600' : 'text-zinc-400'
                  }`}
                >
                  Crafting production web apps, mobile PWAs, and clean visual media with disciplined architecture and honest craftsmanship.
                </p>
              </div>

              {/* Primary Hero Action Buttons */}
              <div className="flex flex-wrap items-center justify-center lg:justify-end gap-3">
                <MagneticWrap>
                  <a
                    href="#projects"
                    className="group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white font-display font-bold text-xs sm:text-sm tracking-wide shadow-[0_12px_32px_-8px_rgba(99,102,241,0.65)] hover:shadow-[0_16px_40px_-8px_rgba(139,92,246,0.8)] hover:scale-[1.03] active:scale-95 transition-all"
                  >
                    <span>View Projects</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </a>
                </MagneticWrap>

                <MagneticWrap>
                  <button
                    type="button"
                    onClick={() => setIsChatModalOpen(true)}
                    className={`inline-flex items-center gap-2 px-5 py-3 rounded-full font-display font-bold text-xs sm:text-sm border transition-all cursor-pointer active:scale-95 ${
                      isLight
                        ? 'bg-white hover:bg-indigo-50 border-indigo-200 text-slate-900 shadow-sm'
                        : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/15 hover:border-sky-400/60 text-white'
                    }`}
                  >
                    <Mail className="w-4 h-4 text-sky-400" />
                    <span>Contact Me</span>
                  </button>
                </MagneticWrap>
              </div>

              {/* CV Download & Quick Preview */}
              <div className="flex items-center gap-4 text-xs">
                <a
                  href="/Ar-jay_Tabangin_CV.pdf"
                  download="Ar-jay_Tabangin_CV.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-sky-400 hover:text-violet-400 border-b border-sky-400/60 pb-0.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CV</span>
                </a>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedCertificate({
                      id: 'cert-cv',
                      title: 'Curriculum Vitae (CV) - Ar-Jay Q. Tabangin',
                      issuer: 'Freelance Programmer, Editor & Customer Service',
                      date: '2026',
                      credentialId: 'CV-ARJAY-TABANGIN',
                      badge: 'Official CV',
                      pdfUrl: '/Ar-jay_Tabangin_CV.pdf',
                      description:
                        'Complete curriculum vitae detailing BSIT education at Bestlink College of the Philippines, corporate customer service at Teleperformance and Concentrix, freelance design & editing, and key achievements.',
                      skills: ['UI/UX', 'Full Stack Development', 'Customer Care', 'Photo/Video Editing'],
                      image: '/certificates/arjay_cv_preview.jpg',
                    })
                  }
                  className={`inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    isLight ? 'text-slate-600 hover:text-indigo-700' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview CV</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2B. HORIZONTAL PROJECT PREVIEW MARQUEE STRIP (Inspired by Video 1)        */}
      {/* ========================================================================= */}
      <div
        aria-label="Deployed projects preview strip"
        className={`showcase-marquee-wrap relative z-20 w-full py-6 sm:py-8 overflow-hidden border-y ${
          isLight ? 'border-indigo-200/70' : 'border-white/8'
        }`}
      >
        {/* Soft Left/Right Edge Vignettes */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-10 sm:w-24 bg-gradient-to-r ${
            isLight ? 'from-[#F4F6FB] to-transparent' : 'from-[#06070D] to-transparent'
          }`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-10 sm:w-24 bg-gradient-to-l ${
            isLight ? 'from-[#F4F6FB] to-transparent' : 'from-[#06070D] to-transparent'
          }`}
        />
        <div className="showcase-marquee-track flex flex-nowrap items-center gap-4 sm:gap-5 px-4">
          {[...PORTFOLIO_PROJECTS, ...PORTFOLIO_PROJECTS].map((proj, idx) => (
            <Link
              key={`${proj.id}-strip-${idx}`}
              href={proj.caseStudyUrl}
              className={`group relative block w-[250px] h-[156px] sm:w-[300px] sm:h-[188px] rounded-2xl overflow-hidden shrink-0 border transition-all duration-300 hover:-translate-y-1 ${
                isLight
                  ? 'border-indigo-200/80 shadow-md hover:border-violet-500'
                  : 'border-white/12 shadow-xl hover:border-violet-400/70'
              }`}
            >
              <Image
                src={proj.image}
                alt={proj.title}
                fill
                sizes="290px"
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#06070D]/90 via-[#06070D]/20 to-transparent" />
              <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <span className="block text-[9.5px] font-mono uppercase tracking-wider text-sky-300">
                    {proj.status}
                  </span>
                  <span className="block font-display font-bold text-xs text-white truncate">
                    {proj.title}
                  </span>
                </div>
                <span className="w-6 h-6 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center text-white shrink-0 group-hover:bg-violet-500 transition-colors">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. SERVICES SECTION — VIDEO 1 SIGNATURE NUMBERED EDITORIAL SHEET          */}
      {/* ========================================================================= */}
      <section id="services" className="relative z-20 py-16 sm:py-24 px-4 sm:px-8 lg:px-12">
        <div
          className={`ip-services-sheet max-w-7xl mx-auto rounded-[32px] sm:rounded-[44px] px-5 sm:px-10 lg:px-14 py-12 sm:py-16 lg:py-20 border transition-colors ${
            isLight
              ? 'bg-white border-indigo-200/80 shadow-[0_24px_64px_-22px_rgba(15,23,42,0.12)]'
              : 'bg-[#F4F6FB] text-[#0F172A] border-white/15 shadow-[0_30px_90px_-24px_rgba(99,102,241,0.3)]'
          }`}
        >
          <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-10 sm:mb-14">
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.22em] text-indigo-600">
              Capabilities &amp; Craft
            </span>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-[-0.03em] text-[#0B0E1A]">
              SERVICES
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Multidisciplinary engineering, interface design, visual editing, and reliable client support built from real-world projects and corporate experience.
            </p>
          </div>

          <div className="divide-y divide-slate-200/90">
            {PORTFOLIO_SERVICES.map((svc, idx) => (
              <div
                key={svc.num}
                data-reveal="up"
                style={{ '--reveal-delay': `${idx * 70}ms` } as React.CSSProperties}
                className="group py-7 sm:py-9 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start transition-colors hover:bg-indigo-50/55 -mx-3 px-3 sm:-mx-5 sm:px-5 rounded-2xl"
              >
                <div className="md:col-span-2 flex items-center gap-3">
                  <span className="ip-number-gradient font-display text-4xl sm:text-5xl font-bold tracking-tight tabular-nums">
                    {svc.num}
                  </span>
                </div>

                <div className="md:col-span-6 space-y-1.5">
                  <span className="text-[10.5px] font-mono font-bold uppercase tracking-[0.16em] text-indigo-600">
                    {svc.subtitle}
                  </span>
                  <h3 className="font-display text-lg sm:text-2xl font-bold uppercase tracking-tight text-[#0F172A] group-hover:text-indigo-700 transition-colors">
                    {svc.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {svc.description}
                  </p>
                </div>

                <div className="md:col-span-4 flex flex-wrap gap-1.5 md:justify-end pt-1">
                  {svc.capabilities.map((cap) => (
                    <span
                      key={cap}
                      className="px-3 py-1 rounded-full bg-slate-100 group-hover:bg-white border border-slate-200/90 text-[11px] font-semibold text-slate-700"
                    >
                      {cap}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. PROJECTS SECTION — VIDEO 1 NUMBERED DARK BENTO SHOWCASE                */}
      {/* ========================================================================= */}
      <section id="projects" className="relative z-20 py-16 sm:py-24 px-4 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto space-y-10 sm:space-y-14">
          {/* Header + Filter Pills */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-sky-400">
                <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                Deployed Platforms &amp; Case Studies
              </span>
              <h2
                className={`font-display text-4xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-[-0.03em] ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                PROJECTS
              </h2>
              <p
                className={`text-xs sm:text-sm max-w-2xl leading-relaxed ${
                  isLight ? 'text-slate-600' : 'text-zinc-400'
                }`}
              >
                Production full-stack web apps, delivery platforms, and Progressive Web Apps built with Next.js, Python (FastAPI), TypeScript, OAuth APIs, and cloud databases.
              </p>
            </div>

            <div
              className={`flex items-center gap-1.5 p-1.5 rounded-2xl border self-start md:self-auto ${
                isLight
                  ? 'bg-white border-slate-200 shadow-xs'
                  : 'bg-white/[0.04] border-white/10'
              }`}
            >
              {(['ALL', 'WEB', 'PWA'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-1.5 rounded-xl text-xs font-display font-bold tracking-wide transition-all cursor-pointer ${
                    activeTab === tab
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md'
                      : isLight
                        ? 'text-slate-600 hover:text-slate-900'
                        : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {tab === 'ALL' ? 'All Projects' : tab === 'WEB' ? 'Websites' : 'PWA & Mobile'}
                </button>
              ))}
            </div>
          </div>

          {/* Stacked Numbered Interactive Bento Project Cards (01..05) */}
          <div className="space-y-7 sm:space-y-8">
            {filteredProjects.map((project, idx) => {
              const numLabel = String(idx + 1).padStart(2, '0');
              return (
                <TiltCard
                  key={project.id}
                  maxTilt={1.4}
                  reveal="up"
                  revealDelayMs={(idx % 3) * 70}
                  className={`ip-glass-card group rounded-[28px] sm:rounded-[34px] overflow-hidden border transition-all duration-300 ${
                    isLight
                      ? 'bg-white border-slate-200/90 hover:border-indigo-400 shadow-lg'
                      : 'bg-[#0C1020]/85 border-white/10 hover:border-violet-400/55 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] hover:shadow-[0_28px_70px_-20px_rgba(99,102,241,0.32)]'
                  }`}
                >
                  <div className="p-5 sm:p-7 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                    {/* Left / Top: Project Number, Meta, Description & CTAs */}
                    <div
                      className={`lg:col-span-6 space-y-4 ${
                        idx % 2 === 1 ? 'lg:order-2' : 'lg:order-1'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-baseline gap-3">
                          <span className="ip-number-gradient font-display text-4xl sm:text-5xl font-bold tracking-tight">
                            {numLabel}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/12 text-emerald-400 border border-emerald-400/30">
                            {project.status}
                          </span>
                        </div>
                        <span
                          className={`text-[10.5px] font-mono px-2.5 py-1 rounded-full border ${
                            isLight
                              ? 'bg-slate-50 border-slate-200 text-slate-600'
                              : 'bg-white/[0.04] border-white/10 text-zinc-300'
                          }`}
                        >
                          {project.role}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-sky-400">
                          {project.type}
                        </p>
                        <h3
                          className={`font-display text-2xl sm:text-[26px] font-bold leading-tight transition-colors ${
                            isLight
                              ? 'text-slate-900 group-hover:text-indigo-700'
                              : 'text-white group-hover:text-sky-300'
                          }`}
                        >
                          {project.title}
                        </h3>
                      </div>

                      <p
                        className={`text-xs sm:text-sm leading-relaxed ${
                          isLight ? 'text-slate-600' : 'text-zinc-300/90'
                        }`}
                      >
                        {project.description}
                      </p>

                      <ul className="space-y-1.5 pt-2 border-t border-white/8">
                        {project.highlights.map((h, i) => (
                          <li
                            key={i}
                            className={`flex items-start gap-2 text-xs leading-relaxed ${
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
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                              isLight
                                ? 'bg-slate-100 border-slate-200 text-slate-700'
                                : 'bg-white/[0.04] border-white/10 text-zinc-200'
                            }`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="pt-2 flex flex-wrap items-center gap-2.5">
                        <MagneticWrap maxOffset={3}>
                          <Link
                            href={project.caseStudyUrl}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-bold shadow-md hover:brightness-110 transition-all"
                          >
                            <span>View Case Study</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </MagneticWrap>

                        {project.link && project.link !== '#' && (
                          <a
                            href={project.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold transition-all ${
                              isLight
                                ? 'bg-slate-100 hover:bg-indigo-50 border-slate-200 text-slate-800'
                                : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/12 text-zinc-200'
                            }`}
                          >
                            <span>Live Demo</span>
                            <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => setSelectedProject(project)}
                          className={`px-3 py-2 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                            isLight
                              ? 'text-slate-500 hover:text-indigo-700'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          Quick Preview
                        </button>
                      </div>
                    </div>

                    {/* Right / Bottom: Framed Animated Preview */}
                    <div
                      className={`lg:col-span-6 ${idx % 2 === 1 ? 'lg:order-1' : 'lg:order-2'}`}
                    >
                      <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-white/12 bg-[#070912] shadow-2xl">
                        <Image
                          src={project.image}
                          alt={project.title}
                          fill
                          sizes="(max-width: 1024px) 100vw, 560px"
                          className="object-cover group-hover:scale-[1.04] transition-transform duration-700 ease-out"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-blue-500/10 via-transparent to-violet-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                      </div>
                    </div>
                  </div>
                </TiltCard>
              );
            })}
          </div>

          <p
            className={`text-xs text-center max-w-2xl mx-auto leading-relaxed ${
              isLight ? 'text-slate-600' : 'text-zinc-400'
            }`}
          >
            All featured applications are live production deployments across Vercel, Render, and Railway — planned, architected, and directed by Ar-jay with light AI-assisted coding support during implementation.
          </p>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. ABOUT, EXPERIENCE TIMELINE, EDUCATION & ACHIEVEMENTS                   */}
      {/* ========================================================================= */}
      <section
        id="experience"
        className="relative z-20 py-16 sm:py-24 px-4 sm:px-8 lg:px-12 border-t border-white/8"
      >
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="space-y-2.5 max-w-3xl">
            <span className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-violet-400">
              <Briefcase className="w-3.5 h-3.5 text-sky-400" />
              About &amp; Track Record
            </span>
            <h2
              className={`font-display text-3xl sm:text-5xl font-bold uppercase tracking-[-0.03em] ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              Experience, Education &amp; Honors
            </h2>
            <p
              className={`text-xs sm:text-sm leading-relaxed ${
                isLight ? 'text-slate-600' : 'text-zinc-400'
              }`}
            >
              A proven track record blending freelance full-stack &amp; visual media production, corporate customer support at Teleperformance &amp; Concentrix, and formal academic training in IT and Architecture.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* LEFT: WORK EXPERIENCE INTERACTIVE TIMELINE */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-500/12 text-sky-400 flex items-center justify-center border border-blue-400/25">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-lg font-display font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    Work Experience
                  </h3>
                  <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                    Full-Stack Engineering, Creative Media &amp; Corporate Support
                  </p>
                </div>
              </div>

              <AnimatedTimeline>
                {WORK_EXPERIENCE.map((exp, idx) => (
                  <div
                    key={exp.id}
                    data-reveal="left"
                    style={{ '--reveal-delay': `${idx * 90}ms` } as React.CSSProperties}
                    className={`ip-glass-card relative group p-5 sm:p-6 rounded-3xl border transition-all duration-300 hover:-translate-y-1 space-y-3.5 ${
                      isLight
                        ? 'bg-white border-slate-200 hover:border-indigo-400 shadow-sm'
                        : 'bg-[#0C1020]/80 border-white/10 hover:border-violet-400/50'
                    }`}
                  >
                    <span
                      className={`timeline-node-dot absolute -left-[21px] sm:-left-[33px] top-6 w-3.5 h-3.5 rounded-full border-2 z-10 ${
                        exp.current
                          ? 'bg-sky-400 border-[#06070D] shadow-[0_0_12px_rgba(56,189,248,0.8)]'
                          : 'bg-violet-500/70 border-[#06070D]'
                      }`}
                    />
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-400">
                          {exp.company}
                        </span>
                        <h4
                          className={`text-lg font-display font-bold leading-snug ${
                            isLight ? 'text-slate-900' : 'text-white'
                          }`}
                        >
                          {exp.role}
                        </h4>
                        <p className={`text-xs font-medium ${isLight ? 'text-slate-600' : 'text-zinc-300'}`}>
                          {exp.subtitle}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono border shrink-0 ${
                          isLight
                            ? 'bg-slate-50 border-slate-200 text-slate-700'
                            : 'bg-white/[0.04] border-white/10 text-zinc-300'
                        }`}
                      >
                        <Calendar className="w-3 h-3 text-violet-400" />
                        {exp.period}
                      </span>
                    </div>

                    <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                      {exp.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {exp.highlights.map((tag) => (
                        <span
                          key={tag}
                          className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium border ${
                            isLight
                              ? 'bg-indigo-50/70 border-indigo-200/80 text-indigo-700'
                              : 'bg-white/[0.04] border-white/10 text-zinc-200'
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </AnimatedTimeline>
            </div>

            {/* RIGHT: EDUCATION & ACHIEVEMENTS */}
            <div className="lg:col-span-5 space-y-8">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-violet-500/12 text-violet-400 flex items-center justify-center border border-violet-400/25">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`text-lg font-display font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      Education
                    </h3>
                    <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                      Academic Background &amp; Schools Attended
                    </p>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {EDUCATION_HISTORY.map((edu, idx) => (
                    <div
                      key={edu.id}
                      data-reveal="right"
                      style={{ '--reveal-delay': `${idx * 80}ms` } as React.CSSProperties}
                      className={`ip-glass-card p-5 rounded-3xl border space-y-2 transition-all hover:-translate-y-0.5 ${
                        isLight
                          ? 'bg-white border-slate-200 hover:border-indigo-400'
                          : 'bg-[#0C1020]/80 border-white/10 hover:border-sky-400/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                            edu.status === 'Current'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-400/30'
                              : isLight
                                ? 'bg-slate-100 text-slate-600 border-slate-200'
                                : 'bg-white/[0.04] text-zinc-400 border-white/10'
                          }`}
                        >
                          {edu.status}
                        </span>
                        <span className="text-[11px] font-mono text-zinc-400">{edu.period}</span>
                      </div>
                      <h4 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        {edu.school}
                      </h4>
                      <p className="text-xs font-semibold text-indigo-400">{edu.program}</p>
                      <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                        {edu.details}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/12 text-amber-400 flex items-center justify-center border border-amber-400/25">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`text-lg font-display font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      Achievements &amp; Awards
                    </h3>
                    <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                      Recognition &amp; Creative Honors
                    </p>
                  </div>
                </div>

                <div
                  className={`ip-glass-card p-5 rounded-3xl border space-y-4 ${
                    isLight
                      ? 'bg-white border-amber-200/90'
                      : 'bg-gradient-to-b from-[#0C1020] to-violet-950/20 border-violet-400/25'
                  }`}
                >
                  {ACHIEVEMENTS.map((ach, idx) => (
                    <div
                      key={ach.id}
                      className={`flex items-start gap-3 ${idx !== 0 ? 'pt-3.5 border-t border-white/10' : ''}`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-amber-500/12 border border-amber-400/25 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
                        <Award className="w-4 h-4" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                            {ach.title}
                          </h4>
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-violet-500/12 text-violet-300 border border-violet-400/25">
                            {ach.year}
                          </span>
                        </div>
                        <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                          {ach.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* How I Work — Independent Engineering Mindset */}
          <div
            className={`ip-glass-card relative overflow-hidden p-6 sm:p-8 rounded-3xl border ${
              isLight
                ? 'bg-white border-indigo-200/80 shadow-sm'
                : 'bg-[#0C1020]/85 border-white/10'
            }`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-blue-500 via-violet-500 to-transparent"
            />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 space-y-2.5">
                <span className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-sky-400">
                  How I Work
                </span>
                <h3 className={`font-display text-2xl font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Independent Craft, Thoughtful Tooling
                </h3>
                <blockquote
                  className={`border-l-2 border-violet-500 pl-3.5 text-xs sm:text-sm font-medium ${
                    isLight ? 'text-slate-700' : 'text-zinc-200'
                  }`}
                >
                  &ldquo;AI supports my process. It doesn&apos;t replace my thinking.&rdquo;
                </blockquote>
              </div>
              <div className="lg:col-span-8 space-y-4">
                <div className={`space-y-2.5 text-xs sm:text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-300'}`}>
                  <p>
                    I believe in learning by building, experimenting, and solving problems independently.
                  </p>
                  <p>
                    I occasionally use AI tools as a learning and productivity aid when I need guidance, explore possible solutions, or work through unfamiliar challenges. However, I take responsibility for understanding, reviewing, testing, and refining the work I create.
                  </p>
                </div>
                <div className="pt-3 border-t border-white/10 flex flex-wrap gap-x-6 gap-y-2 text-xs font-mono text-zinc-400">
                  <span><strong className="text-sky-400">01</strong> Build &amp; problem-solve first</span>
                  <span><strong className="text-violet-400">02</strong> Review &amp; understand every line</span>
                  <span><strong className="text-fuchsia-400">03</strong> Test &amp; refine before shipping</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. SKILLS & ENGINEERING STACK (NO ARBITRARY PERCENTAGE BARS!)             */}
      {/* ========================================================================= */}
      <section
        id="skills"
        className="relative z-20 py-16 sm:py-24 px-4 sm:px-8 lg:px-12 border-t border-white/8"
      >
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <span className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-sky-400">
                <Code2 className="w-3.5 h-3.5 text-violet-400" />
                Technical Stack
              </span>
              <h2
                className={`font-display text-3xl sm:text-5xl font-bold uppercase tracking-[-0.03em] ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                Skills &amp; Engineering Arsenal
              </h2>
              <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                Technologies, frameworks, and tools actively used across deployed web apps, mobile PWAs, databases, and creative workflows.
              </p>
            </div>

            {/* Interactive Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveSkillFilter('all')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeSkillFilter === 'all'
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                    : isLight
                      ? 'bg-white border border-slate-200 text-slate-600 hover:text-indigo-700'
                      : 'bg-white/[0.04] border border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                All Stacks
              </button>
              {SKILL_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveSkillFilter(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    activeSkillFilter === cat.id
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                      : isLight
                        ? 'bg-white border border-slate-200 text-slate-600 hover:text-indigo-700'
                        : 'bg-white/[0.04] border border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat.title.split(',')[0].split('&')[0].trim()}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSkillCategories.map((cat, idx) => (
              <div
                key={cat.id}
                data-reveal="subtle"
                style={{ '--reveal-delay': `${idx * 65}ms` } as React.CSSProperties}
                className={`ip-glass-card group p-6 sm:p-7 rounded-3xl border space-y-4 transition-all duration-300 hover:-translate-y-1 ${
                  cat.id === 'tools' && activeSkillFilter === 'all' ? 'md:col-span-2 lg:col-span-2' : ''
                } ${
                  isLight
                    ? 'bg-white border-slate-200 hover:border-indigo-400 shadow-sm'
                    : 'bg-[#0C1020]/80 border-white/10 hover:border-violet-400/55'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500/18 to-violet-500/18 text-sky-400 flex items-center justify-center border border-indigo-400/25">
                    {SKILL_ICONS[cat.id]}
                  </div>
                  <span className="text-[11px] font-mono text-indigo-400 font-semibold">
                    {cat.skills.length} tools
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className={`font-display text-lg font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {cat.title}
                  </h3>
                  <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                    {cat.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {cat.skills.map((skill) => (
                    <span
                      key={skill}
                      className={`px-3 py-1 rounded-xl text-xs font-medium border transition-colors ${
                        isLight
                          ? 'bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/70'
                          : 'bg-white/[0.04] border-white/10 text-zinc-200 hover:border-sky-400/50 hover:bg-blue-500/10'
                      }`}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div
            className={`p-5 rounded-3xl border border-dashed flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
              isLight ? 'bg-white/70 border-indigo-200' : 'bg-white/[0.02] border-white/15'
            }`}
          >
            <div className="space-y-1">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-violet-400">
                Supporting Cross-Functional Capabilities
              </span>
              <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-zinc-300'}`}>
                Certified Customer Service (Concentrix Healthcare Account &amp; Teleperformance) &bull; Multimedia Post-Production (Photoshop, Premiere Pro, CapCut, Color Grading).
              </p>
            </div>
            <a
              href="#edits"
              className={`px-4 py-2 rounded-full border text-xs font-bold whitespace-nowrap transition-colors ${
                isLight
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                  : 'bg-indigo-500/15 border-indigo-400/35 text-sky-300 hover:bg-indigo-500/25 hover:text-white'
              }`}
            >
              View Edit Samples ↓
            </a>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 7. PHOTO EDITING & BEFORE/AFTER RETOUCHING SAMPLES                        */}
      {/* ========================================================================= */}
      <section
        id="edits"
        className="relative z-20 py-16 sm:py-24 px-4 sm:px-8 lg:px-12 border-t border-white/8"
      >
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-sky-400">
                <SlidersHorizontal className="w-3.5 h-3.5 text-violet-400" />
                Photo Editing &amp; Retouching Showcase
              </span>
              <h2
                className={`font-display text-3xl sm:text-5xl font-bold uppercase tracking-[-0.03em] ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                Before &amp; After Edit Samples
              </h2>
              <p className={`text-xs sm:text-sm max-w-2xl leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                Interactive product retouching &amp; restoration comparisons from the{' '}
                <strong className={isLight ? 'text-slate-900' : 'text-white'}>Sole Surgeon Atelier</strong> archive. Drag the divider or toggle Before / After to inspect every detail.
              </p>
            </div>

            <div
              className={`flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl border self-start lg:self-auto ${
                isLight ? 'bg-white border-slate-200' : 'bg-white/[0.04] border-white/10'
              }`}
            >
              {EDIT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveEditCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                    activeEditCategory === cat
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                      : isLight
                        ? 'text-slate-600 hover:text-slate-900'
                        : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat === 'All' ? `All (${EDIT_SAMPLES.length})` : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {filteredEdits.map((sample, idx) => {
              const isOddLast = filteredEdits.length % 2 === 1 && idx === filteredEdits.length - 1;
              return (
                <div
                  key={sample.id}
                  data-reveal="clip-up"
                  style={{ '--reveal-delay': `${(idx % 2) * 90}ms` } as React.CSSProperties}
                  className={isOddLast ? 'md:col-span-2 md:max-w-[calc(50%-0.875rem)] md:mx-auto md:w-full' : ''}
                >
                  <BeforeAfterEditCard
                    title={sample.title}
                    subject={sample.subject}
                    category={sample.category}
                    beforeImage={sample.beforeImage}
                    afterImage={sample.afterImage}
                    editNotes={sample.editNotes}
                    techniques={sample.techniques}
                    delayOffsetMs={(idx % 4) * 450}
                    priority={false}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 8. CERTIFICATES & ACCREDITATIONS (CAPTURE-PROTECTED GALLERY)              */}
      {/* ========================================================================= */}
      <section
        id="certificates"
        ref={certSectionRef}
        onContextMenu={(e) => e.preventDefault()}
        className="cert-protected relative z-20 py-16 sm:py-24 px-4 sm:px-8 lg:px-12 border-t border-white/8"
      >
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-sky-400">
                  <Award className="w-3.5 h-3.5 text-violet-400" />
                  Verified Credentials
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-500/12 border border-indigo-400/30 text-[10px] font-mono font-semibold text-indigo-300">
                  <ShieldCheck className="w-3 h-3 text-sky-400" />
                  Capture Protected
                </span>
              </div>
              <h2
                className={`font-display text-3xl sm:text-5xl font-bold uppercase tracking-[-0.03em] ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                Certificates &amp; Accreditations
              </h2>
              <p className={`text-xs sm:text-sm max-w-2xl leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                Official certifications, coursework achievements, and verified credentials in Digital Transformation, Cybersecurity, Blockchain, AI-Driven Development, and Corporate Client Care.
              </p>
            </div>

            <div
              className={`inline-flex items-center gap-3 self-start md:self-auto px-4 py-2 rounded-full border text-xs shrink-0 ${
                isLight ? 'bg-white border-slate-200' : 'bg-white/[0.04] border-white/10'
              }`}
            >
              <span className="font-mono font-bold tabular-nums">
                {String(activeCertIndex + 1).padStart(2, '0')}
                <span className="text-zinc-500 font-normal">
                  {' '}
                  / {String(PORTFOLIO_CERTIFICATES.length).padStart(2, '0')}
                </span>
              </span>
              <span className="h-3.5 w-px bg-white/15" />
              <span className="text-zinc-400 inline-flex items-center gap-1">
                Swipe or slide
                <ArrowRight className="w-3 h-3 text-sky-400" />
              </span>
            </div>
          </div>

          <div className="cert-print-notice">
            Protected Credentials — Ar-jay Tabangin&apos;s certificates are restricted from printing and screenshot exports.
          </div>

          <div className="cert-no-print relative space-y-5">
            {isCertShielded && (
              <div
                role="alert"
                className="cert-privacy-shield absolute inset-0 z-30 rounded-3xl bg-[#06070D]/95 border border-violet-500/50 shadow-2xl backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center space-y-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-400/35 flex items-center justify-center text-violet-300">
                  <Lock className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-white">
                  {certShieldReason === 'capture'
                    ? 'Screenshot & Capture Restricted'
                    : 'Protected Credential View Paused'}
                </h3>
                <p className="text-xs text-zinc-400 max-w-sm">
                  Screen capture, printing, and saving are restricted to protect Ar-jay Tabangin&apos;s official credentials.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsCertShielded(false);
                    setCertShieldReason(null);
                  }}
                  className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white cursor-pointer"
                >
                  Resume View
                </button>
              </div>
            )}

            <div
              ref={certSliderRef}
              onScroll={handleCertScroll}
              aria-label="Certificates carousel"
              className={`relative flex items-stretch gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pt-2 pb-3 ${
                isCertShielded ? 'opacity-0 invisible pointer-events-none' : 'opacity-100 visible'
              }`}
            >
              {PORTFOLIO_CERTIFICATES.map((cert, idx) => (
                <div
                  key={cert.id}
                  ref={(el) => {
                    certCardRefs.current[idx] = el;
                  }}
                  onMouseEnter={(e) => handleCertHoverStart(cert, e.currentTarget)}
                  onMouseLeave={handleCertHoverEnd}
                  onClick={() => {
                    clearCertHover();
                    setSelectedCertificate(cert);
                  }}
                  className={`ip-glass-card group relative snap-start shrink-0 w-[82vw] max-w-[350px] sm:w-[410px] p-5 rounded-3xl border cursor-pointer transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between space-y-4 ${
                    isLight
                      ? 'bg-white border-slate-200 hover:border-indigo-400 shadow-sm'
                      : 'bg-[#0C1020]/85 border-white/10 hover:border-violet-400/60 shadow-lg'
                  }`}
                >
                  <div className="space-y-4">
                    <div
                      onContextMenu={(e) => e.preventDefault()}
                      onDragStart={(e) => e.preventDefault()}
                      className="cert-protected relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 select-none"
                    >
                      {!isCertShielded && (
                        <Image
                          src={cert.image}
                          alt={cert.title}
                          fill
                          unoptimized
                          draggable={false}
                          className="object-cover object-top group-hover:scale-105 transition-transform duration-500 pointer-events-none"
                        />
                      )}
                      <div aria-hidden="true" className="absolute inset-0 z-10 bg-transparent" />
                      <div className="absolute top-3 left-3 z-20 max-w-[85%] truncate px-2.5 py-1 rounded-full bg-[#06070D]/90 text-[10px] font-mono font-bold text-sky-300 border border-indigo-400/30 pointer-events-none">
                        {cert.badge}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-zinc-400">
                        <span>{cert.date}</span>
                        <span className="truncate">{cert.credentialId}</span>
                      </div>
                      <h3
                        className={`font-bold text-sm sm:text-base leading-snug transition-colors ${
                          isLight
                            ? 'text-slate-900 group-hover:text-indigo-700'
                            : 'text-white group-hover:text-sky-300'
                        }`}
                      >
                        {cert.title}
                      </h3>
                      <p className={`text-xs font-medium ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                        {cert.issuer}
                      </p>
                      <p className={`text-xs line-clamp-2 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                        {cert.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                    <span className="text-zinc-500 text-[11px] inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                      <span>View Only · Protected</span>
                    </span>
                    <span className="text-indigo-400 font-bold inline-flex items-center gap-1">
                      Preview <Eye className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-2" role="tablist" aria-label="Certificate slides">
                {PORTFOLIO_CERTIFICATES.map((cert, idx) => {
                  const isActive = idx === activeCertIndex;
                  return (
                    <button
                      key={cert.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`View certificate ${idx + 1}: ${cert.title}`}
                      onClick={() => scrollToCertIndex(idx)}
                      className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                        isActive
                          ? 'w-7 bg-gradient-to-r from-blue-500 to-violet-500'
                          : 'w-2 bg-zinc-700 hover:bg-zinc-500'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollCertBy(-1)}
                  disabled={!canScrollCertPrev}
                  aria-label="Previous certificate"
                  className={`w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer disabled:opacity-30 transition-colors ${
                    isLight
                      ? 'bg-white border-slate-200 text-slate-800 hover:border-indigo-400'
                      : 'bg-white/[0.04] border-white/12 text-white hover:border-sky-400'
                  }`}
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCertBy(1)}
                  disabled={!canScrollCertNext}
                  aria-label="Next certificate"
                  className={`w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer disabled:opacity-30 transition-colors ${
                    isLight
                      ? 'bg-white border-slate-200 text-slate-800 hover:border-indigo-400'
                      : 'bg-white/[0.04] border-white/12 text-white hover:border-sky-400'
                  }`}
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 9. INTERACTIVE CONTACT SECTION & FOOTER                                   */}
      {/* ========================================================================= */}
      <footer
        id="contact"
        className="relative z-20 pt-16 sm:pt-24 pb-[max(4rem,calc(3rem+env(safe-area-inset-bottom)))] px-4 sm:px-8 lg:px-12 border-t border-white/10 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 left-1/2 -translate-x-1/2 w-[820px] max-w-[120vw] h-[340px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.18)_0%,rgba(59,130,246,0.1)_48%,transparent_72%)]"
        />

        <div className="relative z-10 max-w-7xl mx-auto space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Info */}
            <div className="lg:col-span-5 space-y-5">
              <span className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-sky-400">
                <Mail className="w-3.5 h-3.5 text-violet-400" />
                Let&apos;s Collaborate
              </span>
              <h2
                className={`font-display text-3xl sm:text-5xl font-bold uppercase tracking-[-0.03em] leading-[1.04] ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                LET&apos;S BUILD <span className="ip-gradient-text">TOGETHER</span>
              </h2>
              <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                Open to IT Internship opportunities, Junior Full-Stack Developer roles, UI/UX design collaborations, and freelance creative media projects.
              </p>

              <div className="space-y-2.5 text-xs sm:text-sm">
                <a
                  href={GMAIL_COMPOSE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 font-semibold text-sky-400 hover:text-violet-400 transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>tabanginarjay@gmail.com</span>
                </a>
                <div className={`flex items-center gap-2.5 ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                  <MapPin className="w-4 h-4 text-violet-400" />
                  <span>Taguig / Metro Manila, Philippines (On-site / Hybrid / Remote)</span>
                </div>
              </div>
            </div>

            {/* Right Inline Functional Contact Form */}
            <div
              className={`ip-glass-card lg:col-span-7 p-6 sm:p-8 rounded-3xl border ${
                isLight
                  ? 'bg-white border-indigo-200/80 shadow-lg'
                  : 'bg-[#0C1020]/90 border-white/12 shadow-2xl'
              }`}
            >
              {contactStatus === 'sent' ? (
                <div className="py-6 text-center space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className={`text-xl font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    Message Sent!
                  </h3>
                  <p className={`text-xs max-w-sm mx-auto ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                    Your inquiry has been delivered to tabanginarjay@gmail.com. Ar-jay will reply shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactStatus('idle')}
                    className="px-5 py-2 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="inline-name" className="font-bold block">
                        Your Name
                      </label>
                      <input
                        id="inline-name"
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        disabled={contactStatus === 'sending'}
                        placeholder="e.g. Alex Rivera"
                        className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-violet-500/40 ${
                          isLight
                            ? 'bg-slate-50 border-slate-200 text-slate-900'
                            : 'bg-white/[0.04] border-white/12 text-white placeholder-zinc-500'
                        }`}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="inline-email" className="font-bold block">
                        Your Email
                      </label>
                      <input
                        id="inline-email"
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        disabled={contactStatus === 'sending'}
                        placeholder="you@company.com"
                        className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-violet-500/40 ${
                          isLight
                            ? 'bg-slate-50 border-slate-200 text-slate-900'
                            : 'bg-white/[0.04] border-white/12 text-white placeholder-zinc-500'
                        }`}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="inline-message" className="font-bold block">
                      Project Overview or Message
                    </label>
                    <textarea
                      id="inline-message"
                      rows={4}
                      required
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      disabled={contactStatus === 'sending'}
                      placeholder="Tell me about the website, mobile app, or opportunity..."
                      className={`w-full px-4 py-2.5 rounded-xl border resize-none focus:outline-none focus:ring-2 focus:ring-violet-500/40 ${
                        isLight
                          ? 'bg-slate-50 border-slate-200 text-slate-900'
                          : 'bg-white/[0.04] border-white/12 text-white placeholder-zinc-500'
                      }`}
                    />
                  </div>

                  {contactStatus === 'error' && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-center justify-between gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 text-[11px]">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {contactError}
                      </span>
                      <a
                        href={buildGmailComposeHref()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline font-bold text-white"
                      >
                        Open Gmail Instead
                      </a>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <a
                      href={buildGmailComposeHref()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-zinc-400 hover:text-sky-400 transition-colors"
                    >
                      Or compose directly in Gmail &rarr;
                    </a>
                    <button
                      type="submit"
                      disabled={contactStatus === 'sending'}
                      className="px-6 py-2.5 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white font-display font-bold text-xs shadow-lg hover:brightness-110 active:scale-95 transition-all inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {contactStatus === 'sending' ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <span>Send Message</span>
                          <Send className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Bottom Copyright Bar */}
          <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
            <div className="flex items-center gap-2.5">
              <span
                className={`w-7 h-7 rounded-lg border flex items-center justify-center p-1 ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#0C1020] border-white/15'
                }`}
              >
                <Image
                  src={isLight ? '/images/arjay-logo-dark.png' : '/images/arjay-logo.png'}
                  alt="Ar-jay Monogram"
                  width={20}
                  height={20}
                  unoptimized
                  className="w-full h-full object-contain"
                />
              </span>
              <span className={isLight ? 'text-slate-700 font-semibold' : 'text-zinc-200 font-semibold'}>
                &copy; 2026 Ar-jay Tabangin
              </span>
            </div>
            <div className="flex items-center gap-4">
              <a href="https://github.com/tabanginarjay-sketch" target="_blank" rel="noopener noreferrer" className="hover:text-sky-400">
                GitHub
              </a>
              <a href="https://www.linkedin.com/in/jay-t-a6bb1a217" target="_blank" rel="noopener noreferrer" className="hover:text-sky-400">
                LinkedIn
              </a>
              <a href="https://www.facebook.com/share/1CstVHcQAw/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" className="hover:text-sky-400">
                Facebook
              </a>
              <a href="https://www.instagram.com/jay.fowp?jplx=YjY0dzk2dzMycG9r&utm_source=qr" target="_blank" rel="noopener noreferrer" className="hover:text-sky-400">
                Instagram
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* ========================================================================= */}
      {/* 10. DIRECT CONSULTATION MODAL                                             */}
      {/* ========================================================================= */}
      {isChatModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md modal-backdrop-anim"
          onClick={closeChatModal}
        >
          <div
            className="relative w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-3xl bg-[#0B0E1A] border border-indigo-400/25 p-6 sm:p-7 shadow-2xl space-y-5 modal-content-anim"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-400">
                  Direct Consultation
                </span>
                <h3 className="font-display text-2xl font-bold text-white">Message Ar-jay</h3>
                <p className="text-xs text-zinc-400">Sent directly to tabanginarjay@gmail.com</p>
              </div>
              <button
                type="button"
                onClick={closeChatModal}
                aria-label="Close modal"
                className="p-2 rounded-xl bg-white/5 text-zinc-400 hover:text-white border border-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {contactStatus === 'sent' ? (
              <div className="py-5 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <p className="text-base font-bold text-white">Message Delivered!</p>
                <button
                  type="button"
                  onClick={closeChatModal}
                  className="px-6 py-2 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-3.5 text-xs">
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-white placeholder-zinc-500 focus:outline-none focus:border-violet-400"
                />
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Your Email Address"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-white placeholder-zinc-500 focus:outline-none focus:border-violet-400"
                />
                <textarea
                  rows={4}
                  required
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Your message..."
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-white placeholder-zinc-500 focus:outline-none focus:border-violet-400 resize-none"
                />
                <div className="flex items-center justify-between gap-2 pt-1">
                  <a
                    href={buildGmailComposeHref()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-zinc-400 hover:text-sky-400"
                  >
                    Open Gmail
                  </a>
                  <button
                    type="submit"
                    disabled={contactStatus === 'sending'}
                    className="px-6 py-2.5 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 text-white font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>{contactStatus === 'sending' ? 'Sending...' : 'Send Message'}</span>
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 11. CERTIFICATE PREVIEW MODAL (CAPTURE-PROTECTED)                         */}
      {/* ========================================================================= */}
      {selectedCertificate && (() => {
        const isCvPreview = selectedCertificate.id === 'cert-cv';
        return (
          <div
            onContextMenu={(e) => e.preventDefault()}
            className="cert-protected cert-no-print fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md modal-backdrop-anim"
            onClick={() => setSelectedCertificate(null)}
          >
            <div
              className="relative w-full max-w-3xl rounded-3xl bg-[#0B0E1A] border border-indigo-400/25 overflow-hidden shadow-2xl space-y-4 my-auto max-h-[92dvh] flex flex-col modal-content-anim"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                className="cert-protected relative aspect-[4/3] sm:aspect-[16/10] max-h-[54dvh] w-full bg-zinc-950 flex items-center justify-center p-3 select-none shrink-0"
              >
                {!isCertShielded ? (
                  <>
                    <Image
                      src={selectedCertificate.image}
                      alt={selectedCertificate.title}
                      fill
                      unoptimized
                      draggable={false}
                      className="object-contain p-2 pointer-events-none"
                    />
                    <div aria-hidden="true" className="absolute inset-0 z-10 bg-transparent" />
                  </>
                ) : (
                  <div className="absolute inset-0 z-20 bg-black flex flex-col items-center justify-center p-6 text-center space-y-2">
                    <Lock className="w-6 h-6 text-violet-400" />
                    <p className="text-sm font-bold text-white">Protected Preview Paused</p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedCertificate(null)}
                  aria-label="Close certificate preview"
                  className="absolute top-3 right-3 p-2 rounded-full bg-black/80 border border-white/15 text-white hover:bg-zinc-900 cursor-pointer z-30"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 sm:p-6 pt-0 space-y-3.5 overflow-y-auto">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-sky-300 px-2 py-0.5 rounded bg-blue-500/15 border border-blue-400/25">
                      {selectedCertificate.credentialId}
                    </span>
                    <span className="text-[11px] font-mono text-zinc-400">
                      {selectedCertificate.badge}
                    </span>
                  </div>
                  <h4 className="text-lg sm:text-xl font-display font-bold text-white">
                    {selectedCertificate.title}
                  </h4>
                  <p className="text-xs text-zinc-400">
                    {selectedCertificate.issuer} • Issued {selectedCertificate.date}
                  </p>
                </div>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {selectedCertificate.description}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCertificate.skills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-0.5 rounded-lg bg-white/[0.05] text-[11px] text-zinc-200 border border-white/10"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {isCvPreview && selectedCertificate.pdfUrl ? (
                      <a
                        href={selectedCertificate.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download CV PDF</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openCertCopyRequest(selectedCertificate.title)}
                        className="px-4 py-2 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Request Official Copy</span>
                      </button>
                    )}
                    {selectedCertificate.verifyUrl && (
                      <a
                        href={selectedCertificate.verifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-full bg-white/[0.06] border border-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
                        <span>Online Verification</span>
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCertificate(null)}
                    className="px-4 py-2 rounded-full bg-white/[0.06] text-white text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* 12. PROJECT QUICK PREVIEW MODAL                                           */}
      {/* ========================================================================= */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="relative w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-3xl bg-[#0B0E1A] border border-indigo-400/25 shadow-2xl space-y-5 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-video w-full bg-zinc-900 shrink-0">
              <Image
                src={selectedProject.image}
                alt={selectedProject.title}
                fill
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project preview"
                className="absolute top-3 right-3 p-2 rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 pt-0 space-y-4">
              <div>
                <span className="text-[11px] font-mono font-bold text-sky-400">
                  {selectedProject.type}
                </span>
                <h4 className="font-display text-2xl font-bold text-white">
                  {selectedProject.title}
                </h4>
              </div>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                {selectedProject.description}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedProject.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-0.5 rounded-lg bg-white/[0.05] text-[11px] text-zinc-200 border border-white/10"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Link
                    href={selectedProject.caseStudyUrl}
                    className="px-4 py-2 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <span>Case Study</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  {selectedProject.link && selectedProject.link !== '#' && (
                    <a
                      href={selectedProject.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-full bg-white/[0.06] border border-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <span>Live Site</span>
                      <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="px-4 py-2 rounded-full bg-white/[0.06] text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Hover Certificate Spotlight */}
      {hoveredCert && !selectedCertificate && !isCertShielded && (
        <div
          key={hoveredCert.cert.id}
          aria-hidden="true"
          style={{ top: `${hoveredCert.top}px` }}
          className={`cert-spotlight-enter cert-protected cert-no-print hidden lg:block fixed z-40 w-[410px] max-h-[calc(100vh-40px)] pointer-events-none ${
            hoveredCert.side === 'right' ? 'right-6 xl:right-10' : 'left-6 xl:left-10'
          }`}
        >
          <div className="rounded-3xl bg-[#0B0E1A]/96 border border-violet-400/45 shadow-2xl overflow-hidden">
            <div className="px-4 py-2 bg-black/80 border-b border-white/10 flex items-center justify-between gap-2 text-[11px] font-mono text-sky-300">
              <span>Certificate Quick Preview</span>
              <span className="text-zinc-400 truncate max-w-[190px]">
                {hoveredCert.cert.credentialId}
              </span>
            </div>
            <div className="relative aspect-[16/10] w-full bg-zinc-950 p-2 select-none">
              <Image
                src={hoveredCert.cert.image}
                alt={hoveredCert.cert.title}
                fill
                unoptimized
                draggable={false}
                className="object-contain p-1.5 pointer-events-none"
              />
            </div>
            <div className="p-4 space-y-1.5 border-t border-white/10">
              <h4 className="text-sm font-bold text-white leading-snug">{hoveredCert.cert.title}</h4>
              <p className="text-xs text-zinc-400">{hoveredCert.cert.issuer}</p>
            </div>
          </div>
        </div>
      )}

      <BackToTop />
    </div>
  );
}
