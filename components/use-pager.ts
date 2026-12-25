"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/** Below this width a page is one column; wider (an iPad on its side) shows two. */
const TWO_COLUMNS_FROM = 900;
/** Room kept free at the bottom for the floating page dock. */
const DOCK_RESERVE = 84;
const GAP = 48;
const SWIPE_PX = 50;

/**
 * Page-turn layout for a chord sheet: the content flows into screen-high
 * columns (two side by side on a wide screen) and you turn whole pages, the way
 * a music stand works, instead of scrolling. The container clips to one page;
 * `next` / `prev` / a horizontal swipe move a page at a time.
 *
 * `deps` should change whenever the content can change length (song, text
 * size, an expanded panel) so the page count is measured again; a new
 * `resetKey` (the song) goes back to page one.
 */
export function usePager(enabled: boolean, deps: unknown, resetKey: unknown) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [layout, setLayout] = useState({ height: 0, columns: 1 });
  const pageRef = useRef(0);
  useLayoutEffect(() => {
    pageRef.current = page;
  }, [page]);

  // A new song starts on page one.
  const [pagesOf, setPagesOf] = useState(resetKey);
  if (pagesOf !== resetKey) {
    setPagesOf(resetKey);
    setPage(0);
  }

  // Size the container to the screen left under the toolbar.
  useLayoutEffect(() => {
    if (!enabled) return;
    const size = () => {
      const el = ref.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const height = Math.max(240, window.innerHeight - top - DOCK_RESERVE);
      const columns = el.clientWidth >= TWO_COLUMNS_FROM ? 2 : 1;
      setLayout((l) => (l.height === height && l.columns === columns ? l : { height, columns }));
    };
    window.scrollTo(0, 0);
    size();
    window.addEventListener("resize", size);
    window.addEventListener("orientationchange", size);
    return () => {
      window.removeEventListener("resize", size);
      window.removeEventListener("orientationchange", size);
    };
  }, [enabled]);

  const pitch = useCallback(() => (ref.current ? ref.current.clientWidth + GAP : 1), []);

  // Count the pages whenever the content or the page size changes.
  useLayoutEffect(() => {
    if (!enabled) return;
    const el = ref.current;
    if (!el) return;
    const count = () => {
      const n = Math.max(1, Math.ceil((el.scrollWidth + GAP - 2) / pitch()));
      setPages(n);
      setPage((p) => Math.min(p, n - 1));
    };
    count();
    // Fonts and lazily drawn diagrams settle after the first paint.
    const t = setTimeout(count, 300);
    const ro = new ResizeObserver(count);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => {
      clearTimeout(t);
      ro.disconnect();
    };
  }, [enabled, layout, deps, pitch]);

  // Show the current page.
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    el.scrollTo({ left: page * pitch(), behavior: "smooth" });
  }, [enabled, page, pages, layout, pitch]);

  const next = useCallback(() => {
    if (pageRef.current >= pages - 1) return false;
    setPage(pageRef.current + 1);
    return true;
  }, [pages]);
  const prev = useCallback(() => {
    if (pageRef.current <= 0) return false;
    setPage(pageRef.current - 1);
    return true;
  }, []);

  // Swipe left / right to turn. Taps (chords) and vertical drags are left alone.
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    let start: { x: number; y: number } | null = null;
    const down = (e: TouchEvent) => {
      const t = e.touches[0];
      start = e.touches.length === 1 && t ? { x: t.clientX, y: t.clientY } : null;
    };
    const up = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      if (!start || !t) return;
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      start = null;
      if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (dx < 0) next();
      else prev();
    };
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchend", up, { passive: true });
    return () => {
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchend", up);
    };
  }, [enabled, next, prev]);

  const style = enabled
    ? {
        height: layout.height || undefined,
        columnCount: layout.columns,
        columnGap: GAP,
        columnFill: "auto" as const,
      }
    : undefined;

  return { ref, page, pages, next, prev, style, atEnd: page >= pages - 1 };
}
