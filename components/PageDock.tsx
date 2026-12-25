"use client";

/** Floating page-turn controls for the page view, in the same spot as the scroll dock. */
export function PageDock({
  page,
  pages,
  onPrev,
  onNext,
  nextLabel,
}: {
  page: number;
  pages: number;
  onPrev: () => void;
  onNext: () => void;
  /** Shown on the last page when "next" carries on to another song. */
  nextLabel?: string;
}) {
  const last = page >= pages - 1;
  return (
    <div className="tap-zone pointer-events-none fixed inset-x-0 z-30 flex justify-center px-4">
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-border-strong bg-bg-elev-2/90 p-1 shadow-lg backdrop-blur">
        <button type="button" onClick={onPrev} disabled={page === 0} aria-label="Previous page" className="dock-btn w-14 disabled:opacity-30">
          <Chevron dir="left" />
        </button>
        <span className="min-w-16 text-center font-mono text-sm text-text-dim tabular-nums" aria-live="polite">
          {page + 1} / {pages}
        </span>
        <button
          type="button"
          onClick={onNext}
          disabled={last && !nextLabel}
          aria-label={last && nextLabel ? nextLabel : "Next page"}
          className="dock-btn gap-1.5 bg-accent px-5 text-bg active:brightness-90 disabled:bg-transparent disabled:text-text disabled:opacity-30"
        >
          {last && nextLabel ? <span className="text-sm">{nextLabel}</span> : null}
          <Chevron dir="right" />
        </button>
      </div>
    </div>
  );
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d={dir === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}

/** Toolbar switch between the long scroll and the page-turn view. */
export function LayoutToggle({ pages, onToggle }: { pages: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={pages}
      aria-label={pages ? "Page view on. Switch to scrolling." : "Switch to page view"}
      title={pages ? "Page view — tap for one long scroll" : "Scrolling — tap for pages you turn"}
      className={`flex h-9 w-10 items-center justify-center rounded-lg transition ${
        pages ? "bg-accent text-bg" : "bg-bg-elev-2 text-text hover:bg-bg-elev"
      }`}
    >
      <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        {pages ? (
          <>
            <path d="M3 5.5c2.5-1 5.5-1 9 1v13c-3.5-2-6.5-2-9-1z" />
            <path d="M21 5.5c-2.5-1-5.5-1-9 1v13c3.5-2 6.5-2 9-1z" />
          </>
        ) : (
          <>
            <rect x="6" y="3" width="12" height="18" rx="2" />
            <path d="M9 8h6M9 12h6M9 16h4" strokeLinecap="round" />
          </>
        )}
      </svg>
    </button>
  );
}
