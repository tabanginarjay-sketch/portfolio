'use client';

import React, { useEffect, useRef } from 'react';
import { Menu, Monitor, Moon, Sun, Volume2, VolumeX } from 'lucide-react';

interface FloatingNavDockProps {
  theme: 'dark' | 'light';
  themePreference?: 'dark' | 'light' | 'system';
  soundEnabled: boolean;
  isMenuOpen: boolean;
  isOverlayOpen?: boolean;
  isThemeBusy: boolean;
  onToggleTheme: (e?: React.MouseEvent<HTMLButtonElement>) => void;
  onToggleSound: () => void;
  onToggleMenu: () => void;
}

const SHOW_AFTER_SCROLL_Y = 72;

export default function FloatingNavDock({
  theme,
  themePreference = theme,
  soundEnabled,
  isMenuOpen,
  isOverlayOpen = false,
  isThemeBusy,
  onToggleTheme,
  onToggleSound,
  onToggleMenu,
}: FloatingNavDockProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const visibleRef = useRef(false);
  const suppressed = isMenuOpen || isOverlayOpen;
  const suppressedRef = useRef(suppressed);

  const syncVisibility = (shouldShow: boolean) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    visibleRef.current = shouldShow;
    wrap.dataset.visible = shouldShow ? 'true' : 'false';
    wrap.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');
    (wrap as HTMLElement & { inert: boolean }).inert = !shouldShow;
  };

  useEffect(() => {
    suppressedRef.current = suppressed;
    syncVisibility(window.scrollY > SHOW_AFTER_SCROLL_Y && !suppressed);
  }, [suppressed]);

  useEffect(() => {
    const onScroll = () => {
      const shouldShow = window.scrollY > SHOW_AFTER_SCROLL_Y && !suppressedRef.current;
      if (shouldShow !== visibleRef.current) {
        syncVisibility(shouldShow);
      }
    };

    // Sync initial state immediately (e.g. page refreshed mid-scroll)
    syncVisibility(window.scrollY > SHOW_AFTER_SCROLL_Y && !suppressedRef.current);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      data-visible="false"
      aria-hidden="true"
      className="floating-nav-dock-wrap fixed top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] sm:top-4 sm:right-6 lg:right-8 z-[45] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform data-[visible=false]:opacity-0 data-[visible=false]:-translate-y-3 data-[visible=false]:scale-95 data-[visible=false]:pointer-events-none data-[visible=true]:opacity-100 data-[visible=true]:translate-y-0 data-[visible=true]:scale-100 data-[visible=true]:pointer-events-auto"
    >
      <div
        role="toolbar"
        aria-label="Quick theme, sound, and navigation controls"
        className="floating-nav-dock flex items-center gap-1.5 sm:gap-2 p-1.5 rounded-full bg-[#090B14]/92 backdrop-blur-md border border-indigo-400/20 shadow-[0_12px_32px_rgba(0,0,0,0.68),0_0_24px_rgba(99,102,241,0.16)]"
      >
        {/* Transition SFX Toggle */}
        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Mute transition sound effects' : 'Enable transition sound effects'}
          title={soundEnabled ? 'Transition SFX: On (click to mute)' : 'Transition SFX: Muted (click to enable)'}
          className="floating-dock-icon-btn flex items-center justify-center w-8 h-8 rounded-full border border-zinc-800/90 bg-zinc-900/90 hover:bg-zinc-800 hover:border-[#22D3EE]/50 text-zinc-300 hover:text-white active:scale-95 transition-all duration-200 cursor-pointer"
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
          )}
        </button>

        {/* Light / Dark Mode Switcher */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-busy={isThemeBusy}
          aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Night Mode'}
          className="floating-dock-theme-btn group flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-full border border-zinc-800/90 bg-zinc-900/90 hover:bg-zinc-800 hover:border-[#22D3EE]/50 text-zinc-200 hover:text-white active:scale-95 transition-all duration-200 cursor-pointer text-[11px] sm:text-xs font-semibold"
        >
          {themePreference === 'system' ? (
            <>
              <Monitor className="w-3.5 h-3.5 text-sky-400" />
              <span>Auto</span>
            </>
          ) : theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400 group-hover:rotate-45 transition-transform duration-300" />
              <span>Light</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-violet-400 group-hover:-rotate-12 transition-transform duration-300" />
              <span>Dark</span>
            </>
          )}
        </button>

        {/* Subtle Hairline Separator */}
        <span aria-hidden="true" className="floating-dock-divider w-px h-4 bg-white/15 mx-0.5" />

        {/* 3-Lines Navigation Drawer Button */}
        <button
          type="button"
          onClick={onToggleMenu}
          aria-expanded={isMenuOpen}
          aria-label="Open navigation menu"
          title="Open navigation menu"
          className="floating-dock-menu-btn group flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/[0.06] hover:bg-violet-500/20 border border-white/10 hover:border-violet-400/60 text-white hover:text-sky-300 active:scale-95 transition-all duration-200 cursor-pointer"
        >
          <Menu className="w-4 h-4 sm:w-[18px] sm:h-[18px] stroke-[2.2]" />
        </button>
      </div>
    </div>
  );
}
