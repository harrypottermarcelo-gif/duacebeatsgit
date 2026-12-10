"use client";

// Honest Dual-Mode Audio Preview Engine:
// 1. If a beat has a real `previewAudioUrl` (uploaded WAV/MP3 master derivative), plays real HTML5 Audio.
// 2. While master files are not yet uploaded (Phase 4 before Phase 7 upload), generates a clean,
//    tempo-accurate (BPM + musical root key) Web Audio API studio synth pulse so the Global Player,
//    play/pause, volume, and seek interactions are 100% functional and audibly verifiable.

import type { StoreBeat } from "@/data/store";

export class StudioPreviewEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private stepTimer: number | null = null;
  private progressTimer: number | null = null;
  private stepIndex = 0;
  private currentTime = 0;
  private volume = 0.72;
  private activeBeat: StoreBeat | null = null;
  private playing = false;
  private onTimeUpdate?: (time: number, duration: number) => void;
  private onEnded?: () => void;

  setCallbacks(
    onTimeUpdate: (time: number, duration: number) => void,
    onEnded: () => void
  ) {
    this.onTimeUpdate = onTimeUpdate;
    this.onEnded = onEnded;
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.28, this.ctx.currentTime, 0.02);
    }
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
  }

  private ensureAudioContext() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.28;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  private triggerSynthStep(beat: StoreBeat, step: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const { rootFreq, pattern } = beat.synthProfile;

    // Kick / 808 pulse
    const kickSteps =
      pattern === "funk"
        ? [0, 3, 6, 8, 11, 14]
        : pattern === "phonk"
          ? [0, 4, 8, 10, 12]
          : pattern === "afro"
            ? [0, 3, 6, 10, 12]
            : [0, 6, 10]; // trap

    if (kickSteps.includes(step % 16)) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(rootFreq * 2.1, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(38, rootFreq * 0.65), now + 0.14);
      gain.gain.setValueAtTime(0.85, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.27);
    }

    // Crisp hi-hat / percussive tick
    if (step % 2 === 0 || (pattern === "trap" && step % 4 === 3)) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(4200 + (step % 4) * 350, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    // Subtle minor chord / lead pulse on bar accents
    if (step % 8 === 0 || step % 16 === 6) {
      const ratios = [1, 1.189, 1.498]; // minor triad
      const noteFreq = rootFreq * 4 * ratios[(step / 2) % ratios.length | 0];
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(noteFreq, now);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1150, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.35);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }

  play(beat: StoreBeat, startAtSec?: number) {
    this.stopTimers();
    const isSame = this.activeBeat?.id === beat.id;
    this.activeBeat = beat;
    if (typeof startAtSec === "number") {
      this.currentTime = Math.max(0, Math.min(beat.durationSec, startAtSec));
    } else if (!isSame) {
      this.currentTime = 0;
      this.stepIndex = 0;
    }
    this.playing = true;

    if (beat.previewAudioUrl) {
      if (!this.audioEl) this.audioEl = new Audio();
      if (this.audioEl.src !== beat.previewAudioUrl) {
        this.audioEl.src = beat.previewAudioUrl;
      }
      this.audioEl.volume = this.volume;
      this.audioEl.currentTime = this.currentTime;
      this.audioEl.ontimeupdate = () => {
        if (!this.audioEl) return;
        this.currentTime = this.audioEl.currentTime;
        this.onTimeUpdate?.(this.currentTime, this.audioEl.duration || beat.durationSec);
      };
      this.audioEl.onended = () => {
        this.playing = false;
        this.onEnded?.();
      };
      this.audioEl.play().catch(() => {});
      return;
    }

    // Web Audio Tempo-Accurate Synth Groove Preview
    this.ensureAudioContext();
    const sixteenthMs = (60 / beat.bpm / 4) * 1000;
    this.triggerSynthStep(beat, this.stepIndex++);
    this.stepTimer = window.setInterval(() => {
      if (!this.playing || !this.activeBeat) return;
      this.triggerSynthStep(this.activeBeat, this.stepIndex++);
    }, sixteenthMs);

    this.progressTimer = window.setInterval(() => {
      if (!this.playing || !this.activeBeat) return;
      this.currentTime += 0.25;
      if (this.currentTime >= this.activeBeat.durationSec) {
        this.currentTime = 0;
        this.pause();
        this.onEnded?.();
        return;
      }
      this.onTimeUpdate?.(this.currentTime, this.activeBeat.durationSec);
    }, 250);
  }

  pause() {
    this.playing = false;
    this.stopTimers();
    if (this.audioEl) this.audioEl.pause();
  }

  seek(seconds: number) {
    if (!this.activeBeat) return;
    const clamped = Math.max(0, Math.min(this.activeBeat.durationSec, seconds));
    this.currentTime = clamped;
    if (this.audioEl && this.activeBeat.previewAudioUrl) {
      this.audioEl.currentTime = clamped;
    }
    this.onTimeUpdate?.(this.currentTime, this.activeBeat.durationSec);
  }

  private stopTimers() {
    if (this.stepTimer !== null) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.progressTimer !== null) {
      clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
  }
}

