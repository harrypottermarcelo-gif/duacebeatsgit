"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Pause, Play, Volume2, X, ShoppingBag } from "lucide-react";
import { formatDuration } from "@/data/store";
import { useAppPreferences } from "@/lib/i18n";
import { useStore } from "@/lib/store-context";

export function GlobalPlayerBar() {
  const { locale } = useAppPreferences();
  const {
    currentBeat,
    isPlaying,
    currentTime,
    duration,
    volume,
    togglePlay,
    seekTo,
    setVolume,
    closePlayer,
  } = useStore();

  if (!currentBeat) return null;

  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/15 bg-obsidian/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:gap-5 sm:px-6 lg:px-8">
        {/* Track Info */}
        <div className="flex min-w-0 items-center gap-3 sm:w-64">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-white/15">
            <Image
              src={currentBeat.cover}
              alt={currentBeat.title}
              fill
              sizes="44px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <Link
              href={`/beats/${currentBeat.slug}`}
              className="block truncate font-display text-sm font-bold text-alabaster hover:text-signal"
            >
              {currentBeat.title}
            </Link>
            <div className="truncate font-mono text-[10px] text-muted-dark">
              {currentBeat.bpm} BPM • {currentBeat.musicalKey} {currentBeat.scale}
            </div>
          </div>
        </div>

        {/* Play/Pause + Scrubber */}
        <div className="flex flex-1 items-center gap-3">
          <button
            type="button"
            onClick={() => togglePlay()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-signal text-obsidian transition-transform hover:scale-105"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            )}
          </button>

          <div className="hidden flex-1 items-center gap-2.5 sm:flex">
            <span className="font-mono text-[10px] text-muted-dark">
              {formatDuration(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration || currentBeat.durationSec}
              step={0.5}
              value={currentTime}
              onChange={(e) => seekTo(Number(e.target.value))}
              aria-label="Seek audio position"
              className="h-1.5 flex-1 cursor-pointer accent-signal"
              style={{
                background: `linear-gradient(to right, #ff6b00 ${pct}%, rgba(255,255,255,0.16) ${pct}%)`,
              }}
            />
            <span className="font-mono text-[10px] text-muted-dark">
              {formatDuration(duration || currentBeat.durationSec)}
            </span>
          </div>
        </div>

        {/* Volume + License CTA + Close */}
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 md:flex">
            <Volume2 className="h-4 w-4 text-muted-dark" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Volume"
              className="w-20 cursor-pointer accent-signal"
            />
          </div>

          <Link
            href={`/beats/${currentBeat.slug}`}
            className="inline-flex items-center gap-1.5 rounded-md bg-alabaster px-3 py-2 font-mono text-[11px] font-semibold text-carbon uppercase hover:bg-white"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {locale === "pt" ? "Licenciar" : "License"}
          </Link>

          <button
            type="button"
            onClick={closePlayer}
            className="rounded p-1.5 text-muted-dark hover:bg-white/10 hover:text-alabaster"
            aria-label="Close player"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

