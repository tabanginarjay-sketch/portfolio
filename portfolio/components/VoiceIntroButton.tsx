'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

interface VoiceIntroButtonProps {
  className?: string;
  compact?: boolean;
}

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:04';
  const total = Math.round(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

export default function VoiceIntroButton({
  className = '',
  compact = false,
}: VoiceIntroButtonProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const durationRef = useRef<number>(4.5);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(4.5);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const audio = new Audio('/audio/arjay-intro.m4a');
    audio.preload = 'metadata';
    audioRef.current = audio;

    const onLoadedMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        durationRef.current = audio.duration;
        setDuration(audio.duration);
      }
    };
    const onTimeUpdate = () => {
      const dur =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : durationRef.current;
      setCurrentTime(audio.currentTime);
      setProgress(Math.min(1, audio.currentTime / dur));
    };
    const onEnded = () => {
      setIsPlaying(false);
      setProgress(0);
      setCurrentTime(0);
    };
    const onPause = () => {
      setIsPlaying(false);
    };
    const onPlay = () => {
      setIsPlaying(true);
    };

    audio.addEventListener('loadedmetadata', onLoadedMeta);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('play', onPlay);

    return () => {
      audio.pause();
      audio.removeEventListener('loadedmetadata', onLoadedMeta);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('play', onPlay);
      audioRef.current = null;
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      return;
    }

    if (audio.ended || (audio.duration && audio.currentTime >= audio.duration - 0.05)) {
      audio.currentTime = 0;
    }
    audio.play().catch(() => {
      setIsPlaying(false);
    });
  };

  return (
    <button
      type="button"
      onClick={togglePlay}
      aria-pressed={isPlaying}
      aria-label={isPlaying ? "Pause Ar-jay's voice introduction" : "Play Ar-jay's voice introduction"}
      title="Listen to Ar-jay's personal voice introduction"
      className={`voice-intro-pill group relative overflow-hidden inline-flex items-center rounded-full bg-zinc-950/90 hover:bg-zinc-900 border transition-all duration-300 shadow-lg active:scale-95 cursor-pointer whitespace-nowrap select-none ${
        compact ? 'gap-1.5 pl-1 pr-2.5 py-1' : 'gap-2.5 pl-1.5 pr-3.5 py-1.5'
      } ${
        isPlaying
          ? 'border-sky-400/70 shadow-[0_8px_28px_-8px_rgba(56,189,248,0.4)]'
          : 'border-white/15 hover:border-violet-400/65'
      } ${className}`}
    >
      {/* Circular Play / Pause Disc */}
      <span
        className={`voice-intro-disc relative flex shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-950/50 group-hover:scale-105 transition-transform ${
          compact ? 'h-6 w-6' : 'h-7 w-7'
        }`}
      >
        {isPlaying ? (
          <Pause className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} fill-current`} />
        ) : (
          <Play className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} fill-current translate-x-[0.5px]`} />
        )}
      </span>

      {/* Label + Animated Mini Waveform Equalizer */}
      <span className={`flex items-center ${compact ? 'gap-1.5' : 'gap-2'}`}>
        <span
          className={`font-bold text-white tracking-tight ${
            compact ? 'text-[10.5px]' : 'text-[11px] sm:text-xs'
          }`}
        >
          {isPlaying ? (compact ? 'Playing' : 'Introducing Ar-jay') : 'Voice Intro'}
        </span>

        {/* 5-bar pure GPU waveform equalizer */}
        <span
          aria-hidden="true"
          className={`voice-eq-bars inline-flex items-end gap-[2px] ${
            compact ? 'h-3' : 'h-3.5'
          } ${isPlaying ? 'is-playing' : ''}`}
        >
          <span className="voice-eq-bar" style={{ height: '42%', animationDelay: '0ms' }} />
          <span className="voice-eq-bar" style={{ height: '82%', animationDelay: '130ms' }} />
          <span className="voice-eq-bar" style={{ height: '60%', animationDelay: '260ms' }} />
          <span className="voice-eq-bar" style={{ height: '94%', animationDelay: '90ms' }} />
          <span className="voice-eq-bar" style={{ height: '48%', animationDelay: '210ms' }} />
        </span>

        {!compact && (
          <span className="text-[10px] font-mono text-zinc-400 tabular-nums">
            {isPlaying ? formatSec(currentTime) : formatSec(duration)}
          </span>
        )}
      </span>

      {/* Subtle Bottom Progress Hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-full bg-gradient-to-r from-[#38BDF8] via-[#8B5CF6] to-[#D946EF] origin-left transition-transform duration-150 ease-linear"
        style={{
          transform: `scaleX(${isPlaying || progress > 0 ? progress : 0})`,
          opacity: isPlaying || progress > 0 ? 1 : 0,
        }}
      />
    </button>
  );
}
