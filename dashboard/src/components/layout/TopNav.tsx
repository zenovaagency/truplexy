import { Link, useLocation } from 'react-router';
import { cn } from '@/lib/cn';
import type { NavItem, NavSection } from '@/app/nav';
import { Count } from '@/components/ui';

export interface TopNavProps {
  /** Sections already filtered to what this person may open; empty sections are skipped. */
  sections: NavSection[];
  hrefFor: (item: NavItem) => string;
  counts?: Record<string, number | undefined>;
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

/**
 * The dark pill in the middle of the top bar: one button per section of the menu
 * (Workspace, AI, Connect, Business). A section opens its first page.
 */
export function SectionNav({ sections, hrefFor, counts }: TopNavProps) {
  const active = useActive({ sections, hrefFor });
  const shown = sections.filter((s) => s.items.length);
  return (
    <nav aria-label="Sections" className="flex items-center gap-1 rounded-full bg-[var(--nav-pill)] p-1.5 shadow-[0_8px_24px_rgb(10_10_10/0.18)] ring-1 ring-white/5">
      {shown.map((s) => {
        const Icon = s.icon;
        const first = s.items[0];
        const on = active?.section.label === s.label;
        const n = s.items.reduce((sum, i) => sum + (counts?.[i.id] ?? 0), 0);
        return (
          <Link
            key={s.label}
            to={hrefFor(first)}
            onMouseEnter={() => void first.prefetch?.()}
            onFocus={() => void first.prefetch?.()}
            aria-current={on ? 'true' : undefined}
            className={cn(
              'relative inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[0.8125rem] font-medium transition-colors duration-200',
              on ? 'bg-white text-[#0a0a0a]' : 'bg-white/[0.06] text-white/65 hover:bg-white/[0.12] hover:text-white',
            )}
          >
            <Icon className="size-4 shrink-0" />
            {s.label}
            {n > 0 && !on && <span className="absolute right-2 top-1.5 size-1.5 rounded-full bg-white" aria-label={`${n} waiting`} />}
          </Link>
        );
      })}
    </nav>
  );
}

/** The pages of the current section, as pills under the top bar. */
export function PageTabs({ sections, hrefFor, counts }: TopNavProps) {
  const active = useActive({ sections, hrefFor });
  const section = active?.section ?? sections.find((s) => s.items.length);
  if (!section) return null;
  return (
    <nav aria-label={`${section.label} pages`} className="-my-1 min-w-0 flex-1 overflow-x-auto py-1 pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-28px),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <ul className="flex min-w-max items-center gap-2">
        {section.items.map((item) => {
          const on = active?.item.id === item.id;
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
