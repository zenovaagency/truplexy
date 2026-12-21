import { useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** What state something is in. Each has its own shape, so it reads without its colour. */
export type Glyph = 'open' | 'working' | 'waiting' | 'done' | 'failed' | 'alert' | 'off' | 'draft' | 'person' | 'live';

const ring = <circle cx="8" cy="8" r="6" />;
/** Marks cut out of a filled disc take the badge's surface colour. */
const cut = 'var(--badge-surface, var(--color-surface))';

const SHAPE: Record<Exclude<Glyph, 'live'>, ReactNode> = {
  open: (
    <>
      {ring}
      <circle cx="8" cy="8" r="1.75" fill="currentColor" stroke="none" />
    </>
  ),
  working: (
    <>
      <circle cx="8" cy="8" r="6" opacity="0.25" />
      <path d="M8 2a6 6 0 0 1 6 6" />
    </>
  ),
  waiting: (
    <>
      {ring}
      <path d="M8 4.75a3.25 3.25 0 0 1 0 6.5z" fill="currentColor" stroke="none" />
    </>
  ),
  done: (
    <>
      <circle cx="8" cy="8" r="7" fill="currentColor" stroke="none" />
      <path d="m5 8.3 2.1 2.1L11 6.2" stroke={cut} />
    </>
  ),
  failed: (
    <>
      <circle cx="8" cy="8" r="7" fill="currentColor" stroke="none" />
      <path d="m5.8 5.8 4.4 4.4m0-4.4-4.4 4.4" stroke={cut} />
    </>
  ),
  alert: (
    <>
      {ring}
      <path d="M8 5v3.4" />
      <circle cx="8" cy="10.8" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  off: (
    <>
      {ring}
      <path d="M5.6 8h4.8" />
    </>
  ),
  draft: <circle cx="8" cy="8" r="6" strokeDasharray="2.3 2.41" />,
  person: (
    <>
      <circle cx="8" cy="8" r="7" fill="currentColor" stroke="none" />
      <circle cx="8" cy="6" r="2.2" fill={cut} stroke="none" />
      <path d="M3.8 12.1a4.4 3.3 0 0 1 8.4 0 5.9 5.9 0 0 1-8.4 0z" fill={cut} stroke="none" />
    </>
  ),
};

/**
 * A status's icon, sized with the text around it. Decoration: the label beside it says the same. A change of
 * status eases the new icon in; the first one is simply there, so a loading table doesn't pop.
 */
export function StatusGlyph({ glyph, className }: { glyph: Glyph; className?: string }) {
  const last = useRef(glyph);
  const changed = useRef(false);
  if (last.current !== glyph) {
    last.current = glyph;
    changed.current = true;
  }
  return (
    // A new key restarts the entrance for each new status.
    <span key={glyph} className={cn('status-glyph', changed.current && 'animate-glyph-in', className)} data-glyph={glyph} aria-hidden>
      {glyph === 'live' ? (
        <span className="dot" data-pulse="" />
      ) : (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" focusable="false">
          {SHAPE[glyph]}
        </svg>
      )}
    </span>
  );
}
