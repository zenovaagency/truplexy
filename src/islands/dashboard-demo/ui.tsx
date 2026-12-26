import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { portrait } from '@/data/people';
import { AVATAR_INK, avatarBackground, avatarSeed } from '@/lib/avatar';

/**
 * Small copies of the dashboard's primitives (dashboard/src/components/ui),
 * without its state and menus. Their colours are the --d-* tokens and .d-*
 * classes of .app-demo in styles/global.css.
 */

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /\w/.test(w))
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

/** A demo person's photo; for anything else (the business), its letters. */
export function Avatar({ name, size = 28, className }: { name: string; size?: number; className?: string }) {
  const photo = portrait(name);
  return (
    <span
      className={cn('inline-grid shrink-0 select-none place-items-center rounded-full font-semibold', className)}
      style={{ width: size, height: size, fontSize: Math.max(8, size * 0.38), color: AVATAR_INK, background: photo ?? avatarBackground(avatarSeed(name)) }}
      aria-hidden="true"
    >
      {!photo && initialsOf(name)}
    </span>
  );
}

const GLYPH = {
  done: (
    <>
      <circle cx="8" cy="8" r="7" fill="currentColor" stroke="none" />
      <path d="m5 8.3 2.1 2.1L11 6.2" stroke="#fff" />
    </>
  ),
  working: (
    <>
      <circle cx="8" cy="8" r="6" opacity="0.25" />
      <path d="M8 2a6 6 0 0 1 6 6" />
    </>
  ),
  person: (
    <>
      <circle cx="8" cy="8" r="7" fill="currentColor" stroke="none" />
      <circle cx="8" cy="6" r="2.2" fill="#fff" stroke="none" />
      <path d="M3.8 12.1a4.4 3.3 0 0 1 8.4 0 5.9 5.9 0 0 1-8.4 0z" fill="#fff" stroke="none" />
    </>
  ),
};

/** A status: a white pill whose icon says the state and carries the colour. */
export function Status({ glyph, tone, children }: { glyph: keyof typeof GLYPH | 'live'; tone: string; children: ReactNode }) {
  return (
    <span className="d-status">
      {glyph === 'live' ? (
        <span className={cn('d-dot mx-[3px]', tone)} aria-hidden="true" />
      ) : (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={cn('size-[13px] flex-none', tone)} aria-hidden="true">
          {GLYPH[glyph]}
        </svg>
      )}
      {children}
    </span>
  );
}

export function Count({ n, on, className }: { n?: number; on?: boolean; className?: string }) {
  if (!n) return null;
  return (
    <span
      className={cn(
        'inline-grid h-[17px] min-w-[17px] place-items-center rounded-full px-1.5 text-[0.625rem] font-semibold tabular-nums',
        on ? 'bg-white/20 text-white' : 'bg-surface-3 text-ink-muted',
        className,
      )}
    >
      {n}
    </span>
  );
}

/** A meter: `value` is 0–1. */
export function Meter({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn('block h-1.5 overflow-hidden rounded-full bg-surface-3', className)} aria-hidden="true">
      <span className="block h-full rounded-full bg-btn" style={{ width: `${Math.round(value * 100)}%` }} />
    </span>
  );
}

/** The page's name on the left, its buttons on the right. */
export function PageHead({ eyebrow, title, aside, children }: { eyebrow?: string; title: string; aside?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex min-h-[38px] items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="text-xs font-medium text-ink-faint">{eyebrow}</p>}
        <div className="flex items-baseline gap-3">
          <p className="truncate text-[1.375rem] font-semibold leading-tight tracking-[-0.025em] text-ink @[700px]:text-[1.5rem]">{title}</p>
          {aside}
        </div>
      </div>
      {/* Drawn, not wired: nothing here is a control. */}
      <div className="flex flex-none items-center gap-2" aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

/** A page's sections, or a small set of options, as a white pill with the current one in ink. Drawn only. */
export function Pills({ items, small, className }: { items: { label: string; icon?: ReactNode; count?: number; on?: boolean }[]; small?: boolean; className?: string }) {
  return (
    <div className={cn('flex w-max gap-1 rounded-full bg-surface p-1 shadow-[0_0_0_1px_var(--color-line)]', className)} aria-hidden="true">
      {items.map((i) => (
        <span
          key={i.label}
          className={cn(
            'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full text-xs font-medium [&_svg]:size-3.5',
            small ? 'h-[26px] px-3' : 'h-[30px] px-3',
            i.on ? 'bg-btn text-white' : 'text-ink-muted',
          )}
        >
          {i.icon}
          {i.label}
          <Count n={i.count} on={i.on} />
        </span>
      ))}
    </div>
  );
}

/** A search field, drawn. */
export function SearchBox({ children, icon, className }: { children: ReactNode; icon: ReactNode; className?: string }) {
  return (
    <span className={cn('flex h-[34px] min-w-0 items-center gap-2 rounded-full border border-line bg-surface px-3 text-[0.8125rem] text-ink-faint [&_svg]:size-4 [&_svg]:flex-none', className)} aria-hidden="true">
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}
