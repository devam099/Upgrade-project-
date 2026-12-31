import { useEffect, useRef, useState } from "react";
import { Music, Pause, Play, Volume2 } from "lucide-react";
import {
  FOCUS_TRACKS,
  FocusAudioEngine,
  getSavedFocusTrack,
  getSavedFocusVolume,
  saveFocusTrack,
  saveFocusVolume,
  useFocusMusicEnabled,
  type FocusTrackId,
} from "@/lib/focus-audio";

export function FocusAudioPlayer() {
  const enabled = useFocusMusicEnabled();
  const engineRef = useRef<FocusAudioEngine | null>(null);
  const [playing, setPlaying] = useState(false);
  const [trackId, setTrackId] = useState<FocusTrackId>("ambient-pad");
  const [volume, setVolume] = useState(0.45);

  useEffect(() => {
    setTrackId(getSavedFocusTrack());
    setVolume(getSavedFocusVolume());
    const engine = new FocusAudioEngine();
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!enabled && playing) {
      engineRef.current?.stop();
      setPlaying(false);
    }
  }, [enabled, playing]);

  if (!enabled) return null;

  const currentTrack = FOCUS_TRACKS.find((t) => t.id === trackId) ?? FOCUS_TRACKS[0]!;

  async function togglePlay() {
    const engine = engineRef.current;
    if (!engine) return;
    if (playing) {
      engine.stop();
      setPlaying(false);
    } else {
      await engine.play(trackId, volume);
      setPlaying(true);
    }
  }

  async function selectTrack(nextId: FocusTrackId) {
    setTrackId(nextId);
    saveFocusTrack(nextId);
    if (playing && engineRef.current) {
      await engineRef.current.play(nextId, volume);
    }
  }

  return (
    <div className="mx-1 mb-5 rounded-lg border border-sidebar-foreground/15 bg-sidebar-foreground/5 p-3">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <Music size={14} className="text-primary shrink-0" />
          <span className="text-xs font-medium truncate">{currentTrack.name}</span>
        </div>
        <button
          type="button"
          onClick={() => void togglePlay()}
          aria-label={playing ? "Pause focus music" : "Play focus music"}
          title={playing ? "Pause focus music" : "Play focus music"}
          className="size-7 rounded-md bg-primary text-primary-foreground grid place-items-center shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
        >
          {playing ? <Pause size={13} /> : <Play size={13} />}
        </button>
      </div>
      <select
        aria-label="Select focus sound"
        value={trackId}
        onChange={(e) => {
          const matched = FOCUS_TRACKS.find((t) => t.id === e.target.value)?.id;
          if (matched) void selectTrack(matched);
        }}
        className="w-full rounded border border-sidebar-foreground/15 bg-sidebar text-sidebar-foreground text-[11px] px-2 py-1 mb-2"
      >
        {FOCUS_TRACKS.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name} · {t.subtitle}
          </option>
        ))}
      </select>
      <div className="flex items-center gap-2">
        <Volume2 size={12} className="text-sidebar-foreground/60 shrink-0" />
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          aria-label="Focus music volume"
          value={volume}
          onChange={(e) => {
            const next = Number(e.target.value);
            setVolume(next);
            saveFocusVolume(next);
            engineRef.current?.setVolume(next);
          }}
          className="w-full accent-primary h-1 cursor-pointer"
        />
      </div>
    </div>
  );
}
