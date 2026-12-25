"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ParsedSong, Segment } from "@/lib/chordpro/parse";
import { pianoVoicing, transposeChord } from "@/lib/music/chords";
import { playChord } from "@/lib/audio";
import { ChordDiagram } from "./ChordDiagram";

interface Props {
  song: ParsedSong;
  semitones: number;
  preferFlat: boolean;
  fontSize: number;
  showPiano: boolean;
  legible?: boolean;
}

interface Cell {
  chord?: string;
  text: string;
}

/**
 * Break a line's segments into word-level cells so the line can wrap while each
 * chord stays above its own word. A chord attaches to the first chunk of its
 * segment; trailing spaces ride along with each word for natural spacing.
 */
function lineToCells(segments: Segment[]): Cell[] {
  const cells: Cell[] = [];
  for (const seg of segments) {
    const chunks = seg.text.match(/\S+\s*|\s+/g);
    if (!chunks || chunks.length === 0) {
      cells.push({ chord: seg.chord, text: seg.text });
    } else {
      chunks.forEach((c, i) => cells.push({ chord: i === 0 ? seg.chord : undefined, text: c }));
    }
  }
  return cells;
}

const EDGE = 8; // px kept clear of the screen edge
const DOCK = 76; // the floating scroll controls

/**
 * A chord's diagram, pinned under (or over) its chord and kept on screen. Fixed
 * to the viewport rather than the line, so the page-turn view's clipped columns
 * can't cut it off; it follows the chord if the sheet moves underneath it.
 */
function ChordPopover({ chord, preferFlat }: { chord: string; preferFlat: boolean }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const voicing = pianoVoicing(chord, preferFlat);

  useLayoutEffect(() => {
    const el = ref.current;
    const anchor = el?.parentElement;
    if (!el || !anchor) return;
    const place = () => {
      const a = anchor.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const left = Math.max(EDGE, Math.min(a.left, vw - box.width - EDGE));
      let top = a.bottom + 4;
      if (top + box.height > window.innerHeight - DOCK) top = Math.max(EDGE, a.top - box.height - 4);
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
    };
    place();
    // Guitar shapes load lazily, so the box can change size after it opens.
    const ro = new ResizeObserver(place);
    ro.observe(el);
    window.addEventListener("scroll", place, { passive: true, capture: true });
    window.addEventListener("resize", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", place, { capture: true });
      window.removeEventListener("resize", place);
    };
  }, [chord]);

  const hear = () => voicing && playChord(voicing.midi);

  return (
    <span
      ref={ref}
      data-chord-popover
      style={{ position: "fixed", top: 0, left: 0, zIndex: 50 }}
      className="rounded-lg border border-border-strong bg-bg-elev-2 p-2 shadow-xl"
    >
      <span className="mb-1 flex items-center gap-2 font-sans text-xs font-semibold text-accent">
        {chord}
        {voicing && (
          <button
            type="button"
            onClick={hear}
            aria-label={`Hear ${chord}`}
            title="Hear it"
            className="ml-auto flex h-7 w-7 items-center justify-center rounded-full bg-bg-elev text-text-dim hover:text-text"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5 6 9H3v6h3l5 4V5z" />
              <path d="M15.5 8.5a5 5 0 0 1 0 7" />
              <path d="M18.5 5.5a9 9 0 0 1 0 13" />
            </svg>
          </button>
        )}
      </span>
      <span className="block cursor-pointer" onClick={hear}>
        <ChordDiagram chord={chord} preferFlat={preferFlat} />
      </span>
    </span>
  );
}

export function ChordSheet({ song, semitones, preferFlat, fontSize, showPiano, legible }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);

  // A tap anywhere else closes the diagram; tapping a chord is handled below.
  useEffect(() => {
    if (openId === null) return;
    const close = (e: PointerEvent) => {
      const t = e.target as Element | null;
      // :not(:empty): words without a chord still have a blank chord slot above them.
      if (!t?.closest?.(".chord:not(:empty), [data-chord-popover]")) setOpenId(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [openId]);

  return (
    <div className={legible ? "sheet legible" : "sheet"} style={{ fontSize }}>
      {song.sections.map((section, si) => (
        <section key={si} className="mb-6">
          {section.label && (
            <div className="mb-1 font-sans text-xs font-semibold uppercase tracking-wider text-accent-2">
              {section.label}
            </div>
          )}
          {section.lines.map((line, li) => {
            if (line.isEmpty) return <div key={li} className="h-3" />;

            // Tablature lines keep fixed monospace spacing and scroll sideways.
            if (line.isTab) {
              return (
                <div key={li} className="tab-line">
                  {line.segments.map((seg, gi) => (
                    <span key={gi}>
                      {seg.chord && (
                        <span className="chord">
                          {transposeChord(seg.chord, semitones, preferFlat)}
                        </span>
                      )}
                      {seg.text}
                    </span>
                  ))}
                </div>
              );
            }

            const cells = lineToCells(line.segments);
            // Instrumental lines have no lyric row to sit on: without this the
            // last chord, which has no spaces after it, drops below the others.
            const chordsOnly = cells.every((c) => !c.text.trim());
            return (
              <div key={li} className={chordsOnly ? "line chords-only" : "line"}>
                {cells.map((cell, gi) => {
                  const id = `${si}-${li}-${gi}`;
                  const chord = cell.chord
                    ? transposeChord(cell.chord, semitones, preferFlat)
                    : undefined;
                  return (
                    <span key={gi} className="cell" style={{ position: "relative" }}>
                      <span
                        className="chord"
                        onClick={
                          chord && showPiano
                            ? () => setOpenId(openId === id ? null : id)
                            : undefined
                        }
                      >
                        {chord ?? ""}
                      </span>
                      <span className="lyric">{cell.text}</span>
                      {chord && showPiano && openId === id && (
                        <ChordPopover chord={chord} preferFlat={preferFlat} />
                      )}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
