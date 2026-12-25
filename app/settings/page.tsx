"use client";

import { useSettings, FONT_SCALE_MAX, FONT_SCALE_MIN } from "@/components/SettingsProvider";

export default function SettingsPage() {
  const { settings, update } = useSettings();

  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Settings</h1>

      <div className="space-y-6">
        <Row
          title="Instrument"
          desc="Juncle = piano keys. Jye = guitar fingering diagrams."
        >
          <div className="flex overflow-hidden rounded-lg border border-border">
            <button
              onClick={() => update({ instrument: "piano" })}
              className={`px-3 py-1.5 text-sm font-medium transition ${
                settings.instrument === "piano" ? "bg-accent text-bg" : "text-text-dim hover:bg-bg-elev"
              }`}
            >
              🎹 Juncle
            </button>
            <button
              onClick={() => update({ instrument: "guitar" })}
              className={`px-3 py-1.5 text-sm font-medium transition ${
                settings.instrument === "guitar" ? "bg-accent text-bg" : "text-text-dim hover:bg-bg-elev"
              }`}
            >
              🎸 Jye
            </button>
          </div>
        </Row>

        <Row
          title="Song layout"
          desc="Scroll = one long sheet with auto-scroll. Pages = screen-high pages you turn with a swipe, the arrows or a page-turner pedal (two side by side on an iPad held sideways)."
        >
          <div className="flex overflow-hidden rounded-lg border border-border">
            {(["scroll", "pages"] as const).map((l) => (
              <button
                key={l}
                onClick={() => update({ layout: l })}
                className={`px-3 py-1.5 text-sm font-medium capitalize transition ${
                  settings.layout === l ? "bg-accent text-bg" : "text-text-dim hover:bg-bg-elev"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </Row>

        <Row
          title="Text size"
          desc="Overall size of the chord sheet. Bump it up if you play without glasses."
        >
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={FONT_SCALE_MIN}
              max={FONT_SCALE_MAX}
              step={0.05}
              aria-label="Text size"
              value={settings.fontScale}
              onChange={(e) => update({ fontScale: Number(e.target.value) })}
              className="w-40 accent-accent"
            />
            <span className="w-12 text-right font-mono text-sm tabular-nums text-text-dim">
              {Math.round(settings.fontScale * 100)}%
            </span>
          </div>
        </Row>

        <Row
          title="High-legibility font"
          desc="Extra letter spacing so similar glyphs (D / B / G / 8) are easy to tell apart."
        >
          <Toggle label="High-legibility font" on={settings.legibleFont} onChange={(v) => update({ legibleFont: v })} />
        </Row>

        <Row
          title="Default transpose"
          desc="Automatically shift every song by this many semitones when it loads (e.g. −3 to sing lower). A song you've put in its own key keeps it."
        >
          <div className="flex items-center gap-1">
            <button
              onClick={() => update((s) => ({ defaultTranspose: Math.max(-11, s.defaultTranspose - 1) }))}
              aria-label="Default transpose down"
              className="h-9 w-9 rounded bg-bg-elev-2 hover:bg-bg-elev"
            >
              −
            </button>
            <span className="w-12 text-center font-mono tabular-nums">
              {settings.defaultTranspose > 0 ? `+${settings.defaultTranspose}` : settings.defaultTranspose}
            </span>
            <button
              onClick={() => update((s) => ({ defaultTranspose: Math.min(11, s.defaultTranspose + 1) }))}
              aria-label="Default transpose up"
              className="h-9 w-9 rounded bg-bg-elev-2 hover:bg-bg-elev"
            >
              +
            </button>
          </div>
        </Row>

        {Object.keys(settings.songTranspose).length > 0 && (
          <Row
            title="Songs in their own key"
            desc={`${Object.keys(settings.songTranspose).length} song${Object.keys(settings.songTranspose).length === 1 ? "" : "s"} open in the key you last chose for them.`}
          >
            <button
              onClick={() => update({ songTranspose: {} })}
              className="rounded-lg border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text"
            >
              Forget all
            </button>
          </Row>
        )}

        <Row
          title="Auto-advance setlist"
          desc="At the end of a song, automatically move to the next one in your setlist."
        >
          <Toggle label="Auto-advance setlist" on={settings.autoAdvance} onChange={(v) => update({ autoAdvance: v })} />
        </Row>

        {settings.autoAdvance && (
          <Row title="Auto-advance delay" desc="Seconds to wait before moving on.">
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={3}
                max={30}
                aria-label="Auto-advance delay"
                value={settings.autoAdvanceSeconds}
                onChange={(e) => update({ autoAdvanceSeconds: Number(e.target.value) })}
                className="w-40 accent-accent"
              />
              <span className="w-12 text-right font-mono text-sm tabular-nums text-text-dim">
                {settings.autoAdvanceSeconds}s
              </span>
            </div>
          </Row>
        )}

        <Row
          title="Chord diagrams"
          desc="Show a chord's shape (piano keys or guitar fingering) when you tap it."
        >
          <Toggle label="Chord diagrams" on={settings.pianoVoicings} onChange={(v) => update({ pianoVoicings: v })} />
        </Row>
      </div>
    </main>
  );
}

function Row({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border pb-5">
      <div className="min-w-0">
        <div className="font-medium">{title}</div>
        <p className="mt-0.5 text-sm text-text-dim">{desc}</p>
      </div>
      <div className="shrink-0 pt-1">{children}</div>
    </div>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!on)}
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`relative h-6 w-11 rounded-full transition ${on ? "bg-accent" : "bg-bg-elev-2"}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-[22px]" : "left-0.5"}`}
      />
    </button>
  );
}
