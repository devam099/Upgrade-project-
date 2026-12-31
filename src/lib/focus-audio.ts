import { useEffect, useState } from "react";

export type FocusTrackId =
  | "ambient-pad"
  | "warm-chords"
  | "soft-rain"
  | "brown-noise"
  | "forest-breeze";

export type FocusTrack = {
  id: FocusTrackId;
  name: string;
  subtitle: string;
};

export const FOCUS_TRACKS: FocusTrack[] = [
  { id: "ambient-pad", name: "Calm Ambient Pad", subtitle: "Warm harmonic drone" },
  { id: "warm-chords", name: "Gentle Piano Chords", subtitle: "Slow instrumental" },
  { id: "soft-rain", name: "Soft Rain", subtitle: "Steady rainfall" },
  { id: "brown-noise", name: "Deep Brown Noise", subtitle: "Pure focus" },
  { id: "forest-breeze", name: "Forest Breeze", subtitle: "Soft wind & air" },
];

const ENABLED_KEY = "upgrade-focus-music";
const TRACK_KEY = "upgrade-focus-track";
const VOLUME_KEY = "upgrade-focus-volume";
const CHANGE_EVENT = "upgrade-focus-music-change";

export function getFocusMusicEnabled(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(ENABLED_KEY) !== "false";
}

export function setFocusMusicEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ENABLED_KEY, String(enabled));
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: enabled }));
}

export function useFocusMusicEnabled(): boolean {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    setEnabled(getFocusMusicEnabled());
    function onChange(e: Event) {
      if (e instanceof CustomEvent && typeof e.detail === "boolean") {
        setEnabled(e.detail);
      } else {
        setEnabled(getFocusMusicEnabled());
      }
    }
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CHANGE_EVENT, onChange);
  }, []);

  return enabled;
}

export function getSavedFocusTrack(): FocusTrackId {
  if (typeof window === "undefined") return "ambient-pad";
  const raw = localStorage.getItem(TRACK_KEY);
  return FOCUS_TRACKS.find((t) => t.id === raw)?.id ?? "ambient-pad";
}

export function saveFocusTrack(id: FocusTrackId) {
  if (typeof window !== "undefined") localStorage.setItem(TRACK_KEY, id);
}

export function getSavedFocusVolume(): number {
  if (typeof window === "undefined") return 0.45;
  const raw = Number(localStorage.getItem(VOLUME_KEY));
  return Number.isFinite(raw) && raw >= 0 && raw <= 1 ? raw : 0.45;
}

export function saveFocusVolume(volume: number) {
  if (typeof window !== "undefined") localStorage.setItem(VOLUME_KEY, String(volume));
}

function createNoiseBuffer(ctx: AudioContext, brown = false): AudioBuffer {
  const length = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 3.2;
    } else {
      data[i] = white * 0.5;
    }
  }
  return buffer;
}

export class FocusAudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private stopFns: Array<() => void> = [];
  private volume = 0.45;

  setVolume(next: number) {
    this.volume = Math.max(0, Math.min(1, next));
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.volume * 0.35, this.ctx.currentTime, 0.08);
    }
  }

  stop() {
    for (const fn of this.stopFns) {
      try {
        fn();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.stopFns = [];
  }

  dispose() {
    this.stop();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.master = null;
    }
  }

  async play(trackId: FocusTrackId, volume: number) {
    if (typeof window === "undefined") return;
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) return;

    this.stop();
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    this.setVolume(volume);

    const ctx = this.ctx;
    const master = this.master!;

    if (trackId === "brown-noise" || trackId === "soft-rain" || trackId === "forest-breeze") {
      const source = ctx.createBufferSource();
      source.buffer = createNoiseBuffer(ctx, trackId !== "soft-rain");
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = trackId === "soft-rain" ? "bandpass" : "lowpass";
      filter.frequency.value =
        trackId === "brown-noise" ? 260 : trackId === "soft-rain" ? 1100 : 480;
      filter.Q.value = trackId === "soft-rain" ? 0.5 : 0.7;

      const gain = ctx.createGain();
      gain.gain.value = trackId === "soft-rain" ? 0.55 : 0.85;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start();

      if (trackId === "forest-breeze") {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.08;
        lfoGain.gain.value = 200;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
        this.stopFns.push(() => {
          lfo.stop();
          lfo.disconnect();
        });
      }

      this.stopFns.push(() => {
        source.stop();
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      });
      return;
    }

    if (trackId === "ambient-pad") {
      const freqs = [174.61, 220.0, 261.63, 329.63]; // F3, A3, C4, E4 (Fmaj7)
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 650;
      filter.connect(master);

      for (const freq of freqs) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        g.gain.value = 0.16;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this.stopFns.push(() => {
          osc.stop();
          osc.disconnect();
          g.disconnect();
        });
      }
      this.stopFns.push(() => filter.disconnect());
      return;
    }

    // warm-chords: slow instrumental progression (no beat, no lyrics)
    const chords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G7
    ];
    let step = 0;

    const triggerChord = () => {
      const chord = chords[step % chords.length]!;
      step++;
      const now = ctx.currentTime;
      for (const freq of chord) {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const env = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = freq;
        filter.type = "lowpass";
        filter.frequency.value = 820;

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.14, now + 0.6);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);

        osc.connect(filter);
        filter.connect(env);
        env.connect(master);
        osc.start(now);
        osc.stop(now + 3.9);
      }
    };

    triggerChord();
    const timer = window.setInterval(triggerChord, 4000);
    this.stopFns.push(() => window.clearInterval(timer));
  }
}
