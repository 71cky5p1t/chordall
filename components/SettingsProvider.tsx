"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { songKey } from "@/lib/providers/group";

export type Instrument = "piano" | "guitar";
export type SheetLayout = "scroll" | "pages";

export interface Settings {
  instrument: Instrument; // piano keys vs guitar fingering ("Jye mode")
  fontScale: number; // multiplies the sheet base size
  legibleFont: boolean; // high-legibility font + extra spacing so D/B/G are distinct
  autoAdvance: boolean; // auto-move to next song at the end
  autoAdvanceSeconds: number;
  defaultTranspose: number; // auto-applied semitone shift on load (e.g. -3)
  pianoVoicings: boolean; // show chord diagrams when tapped
  scrollSpeed: number; // auto-scroll px/sec, kept between songs
  showScale: boolean; // scale keyboard open above the chords (piano)
  layout: SheetLayout; // one long scroll, or side-by-side pages you turn (iPad)
  /** The transpose you last chose for a song, by song (versions share it). */
  songTranspose: Record<string, number>;
}

export const DEFAULT_FONT_SCALE = 1.15;
export const FONT_SCALE_MIN = 0.7;
export const FONT_SCALE_MAX = 2.4;
export const BASE_FONT_PX = 17;
export const SPEED_MIN = 8;
export const SPEED_MAX = 90;

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

const DEFAULTS: Settings = {
  instrument: "piano",
  fontScale: DEFAULT_FONT_SCALE,
  legibleFont: true,
  autoAdvance: false,
  autoAdvanceSeconds: 10,
  defaultTranspose: 0,
  pianoVoicings: true,
  scrollSpeed: 28,
  showScale: false,
  layout: "scroll",
  songTranspose: {},
};

/** The transpose a song opens with: the one you set for it, else the default. */
export function transposeFor(s: Settings, song: { title: string; artist: string }): number {
  return s.songTranspose[songKey(song.title, song.artist)] ?? s.defaultTranspose;
}

/** Remember a song's transpose; going back to the default forgets it. */
export function withSongTranspose(
  s: Settings,
  song: { title: string; artist: string },
  semitones: number,
): Partial<Settings> {
  const key = songKey(song.title, song.artist);
  const next = { ...s.songTranspose };
  if (semitones === s.defaultTranspose) delete next[key];
  else next[key] = semitones;
  return { songTranspose: next };
}

const KEY = "chordall.settings.v1";

interface Ctx {
  settings: Settings;
  update: (patch: Partial<Settings> | ((s: Settings) => Partial<Settings>)) => void;
}

const SettingsCtx = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setSettings({ ...DEFAULTS, ...JSON.parse(raw) });
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      /* ignore */
    }
  }, [settings, hydrated]);

  const update: Ctx["update"] = (patch) =>
    setSettings((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));

  return (
    <SettingsCtx.Provider value={{ settings, update }}>
      {children}
    </SettingsCtx.Provider>
  );
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsCtx);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
