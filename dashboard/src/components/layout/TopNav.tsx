import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { HoverCard } from 'radix-ui';
import { cn } from '@/lib/cn';
import type { NavItem, NavSection } from '@/app/nav';
import { useStoredState } from '@/hooks';
import { Count, Tip } from '@/components/ui';

export interface TopNavProps {
  /** Sections already filtered to what this person may open; empty sections are skipped. */
  sections: NavSection[];
  hrefFor: (item: NavItem) => string;
  counts?: Record<string, number | undefined>;
  /** Keeps each section's last page apart per console ("business" or "platform"). */
  memoryKey: string;
}

/** The section and item the current URL belongs to: the longest matching item path wins. */
function useActive({ sections, hrefFor }: Pick<TopNavProps, 'sections' | 'hrefFor'>) {
  const { pathname } = useLocation();
  let best: { section: NavSection; item: NavItem; len: number } | undefined;
  for (const section of sections) {
    for (const item of section.items) {
      const h = hrefFor(item).replace(/\/+$/, '');
      if ((pathname === h || pathname.startsWith(`${h}/`)) && (!best || h.length > best.len)) best = { section, item, len: h.length };
    }
  }
  return best;
}

const sectionCount = (s: NavSection, counts?: Record<string, number | undefined>) => s.items.reduce((sum, i) => sum + (counts?.[i.id] ?? 0), 0);

/**
 * The dark pill in the middle of the top bar: one button per section. The white
 * highlight slides to the current one. A section opens the page last visited in it
 * (else its first), and hovering it lists its pages for a one-click jump.
 */
export function SectionNav({ sections, hrefFor, counts, memoryKey }: TopNavProps) {
  const active = useActive({ sections, hrefFor });
  const shown = sections.filter((s) => s.items.length);
  const [last, setLast] = useStoredState<Record<string, string>>(`truplexy.nav.last.${memoryKey}`, {});

  // Remember where each section was left.
  const activeSection = active?.section.label;
  const activeItem = active?.item.id;
  useEffect(() => {
    if (activeSection && activeItem && last[activeSection] !== activeItem) setLast({ ...last, [activeSection]: activeItem });
  }, [activeSection, activeItem, last, setLast]);

  // The sliding highlight follows the current section's button.
  const bar = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = bar.current?.querySelector<HTMLElement>('[data-section-active="true"]');
      setPos(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (bar.current) ro.observe(bar.current);
    return () => ro.disconnect();
  }, [activeSection, shown.length]);

  return (
    <nav aria-label="Sections">
      <div ref={bar} className="relative flex items-center gap-1 rounded-full bg-[var(--nav-pill)] p-1.5 shadow-[0_8px_24px_rgb(10_10_10/0.18)] ring-1 ring-white/5">
        {pos && (
          <span
            aria-hidden
            className="absolute top-1.5 h-10 rounded-full bg-white shadow-sm transition-[left,width] duration-300 ease-[var(--ease-out-expo)]"
            style={{ left: pos.left, width: pos.width }}
          />
        )}
        {shown.map((s) => {
          const Icon = s.icon;
          const on = activeSection === s.label;
          const target = s.items.find((i) => i.id === last[s.label]) ?? s.items[0];
          const n = sectionCount(s, counts);
          return (
            <HoverCard.Root key={s.label} openDelay={180} closeDelay={90}>
              <HoverCard.Trigger asChild>
                <Link
                  to={hrefFor(target)}
                  data-section-active={on}
                  onMouseEnter={() => void target.prefetch?.()}
                  onFocus={() => void target.prefetch?.()}
                  aria-current={on ? 'true' : undefined}
                  aria-label={n ? `${s.label}, ${n} waiting` : s.label}
                  className={cn(
                    'relative z-10 inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[0.8125rem] font-medium transition-colors duration-200 xl:px-4',
                    on ? 'text-[#0a0a0a]' : 'text-white/65 hover:bg-white/[0.1] hover:text-white',
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="hidden xl:inline">{s.label}</span>
                  {n > 0 && (
                    <span
                      className={cn(
                        'grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[0.65rem] font-semibold tabular-nums',
                        on ? 'bg-[#0a0a0a] text-white' : 'bg-white text-[#0a0a0a]',
                      )}
                    >
                      {n > 99 ? '99+' : n}
                    </span>
                  )}
                </Link>
              </HoverCard.Trigger>
              <HoverCard.Portal>
                <HoverCard.Content
                  side="bottom"
                  sideOffset={10}
                  className="z-50 w-[248px] rounded-[20px] bg-surface p-1.5 shadow-lg ring-1 ring-line outline-none animate-pop-in"
                >
                  <p className="px-3 pb-1 pt-2 text-xs font-medium text-ink-faint">{s.label}</p>
                  <ul className="grid gap-0.5">
                    {s.items.map((item) => {
                      const ItemIcon = item.icon;
                      const current = activeItem === item.id;
                      return (
                        <li key={item.id}>
                          <Link
                            to={hrefFor(item)}
                            onMouseEnter={() => void item.prefetch?.()}
                            aria-current={current ? 'page' : undefined}
                            className={cn(
                              'flex h-10 items-center gap-3 rounded-full px-3 text-[0.8125rem] font-medium transition-colors',
                              current ? 'bg-btn text-btn-ink' : 'text-ink hover:bg-surface-2',
                            )}
                          >
                            <ItemIcon className={cn('size-4 shrink-0', !current && 'text-ink-faint')} />
                            <span className="flex-1 truncate">{item.label}</span>
                            <Count n={counts?.[item.id]} tone="accent" className={current ? 'bg-btn-ink/20 text-btn-ink' : undefined} />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </HoverCard.Content>
              </HoverCard.Portal>
            </HoverCard.Root>
          );
        })}
      </div>
    </nav>
  );
}

/**
 * The pages of the current section, as pills under the top bar. The current tab is
 * kept in view when the row scrolls, and the row fades out at whichever edge has more.
 */
export function PageTabs({ sections, hrefFor, counts }: Omit<TopNavProps, 'memoryKey'>) {
  const active = useActive({ sections, hrefFor });
  const section = active?.section ?? sections.find((s) => s.items.length);
  const row = useRef<HTMLElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  const activeId = active?.item.id;
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const update = () => setEdges({ start: el.scrollLeft > 2, end: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
    el.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => (el.removeEventListener('scroll', update), ro.disconnect());
  }, [activeId, section?.label]);

  if (!section) return null;
  const SectionIcon = section.icon;
  const mask =
    edges.start || edges.end
      ? `linear-gradient(to right, ${edges.start ? 'transparent, black 28px' : 'black'}, ${edges.end ? 'black calc(100% - 28px), transparent' : 'black'})`
      : undefined;
  return (
    <nav
      ref={row}
      aria-label={`${section.label} pages`}
      className="-my-1 min-w-0 flex-1 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
    >
      <ul className="flex min-w-max items-center gap-2">
        <li className="lg:hidden">
          <Tip content={section.label}>
            <span className="grid size-[38px] place-items-center rounded-full bg-[var(--nav-pill)] text-white" aria-label={section.label}>
              <SectionIcon className="size-4" />
            </span>
          </Tip>
        </li>
        {section.items.map((item) => {
          const on = activeId === item.id;
          const n = counts?.[item.id];
          return (
            <li key={item.id}>
              <Link
                to={hrefFor(item)}
                onMouseEnter={() => void item.prefetch?.()}
                onFocus={() => void item.prefetch?.()}
                aria-current={on ? 'page' : undefined}
                className="pill shadow-[0_1px_2px_rgb(20_10_40/0.04)]"
              >
                {item.label}
                <Count n={n} className={on ? 'bg-btn-ink/20 text-btn-ink' : 'bg-btn text-btn-ink'} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
