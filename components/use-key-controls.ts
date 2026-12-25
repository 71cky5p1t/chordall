"use client";

import { useEffect, useRef } from "react";

export interface KeyControls {
  /** Forward a page (pedal right / down, Page Down, arrow keys). */
  next: () => void;
  /** Back a page. */
  prev: () => void;
  /** Space: play/pause auto-scroll (or turn the page in page view). */
  toggle?: () => void;
  faster?: () => void;
  slower?: () => void;
}

const typing = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
};

/**
 * Hands-free control from a Bluetooth page-turner pedal or a keyboard. Pedals
 * (AirTurn, PageFlip and friends) send arrow keys or Page Up / Down, so every
 * one of those means "next" or "back". Ignored while typing in a field.
 */
export function useKeyControls(controls: KeyControls, enabled = true) {
  const c = useRef(controls);
  useEffect(() => {
    c.current = controls;
  });

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      const k = c.current;
      let act: (() => void) | undefined;
      switch (e.key) {
        case "ArrowRight":
        case "ArrowDown":
        case "PageDown":
          act = k.next;
          break;
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
          act = k.prev;
          break;
        case " ":
          act = k.toggle ?? k.next;
          break;
        case "=":
        case "+":
          act = k.faster;
          break;
        case "-":
        case "_":
          act = k.slower;
          break;
      }
      if (!act) return;
      e.preventDefault();
      // A held pedal shouldn't fly through the song.
      if (!e.repeat) act();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);
}
