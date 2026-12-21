import { useRef, type ComponentProps, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { NavItem, NavSection } from '@/app/nav';
import { useActiveBox } from '@/hooks';
import { Count, Dot, SlidingHighlight, Tip } from '@/components/ui';
import { BrandMark, LogoMark } from './Brand';

export interface SidebarProps {
  /** Sections already filtered to what this person may open; empty sections are skipped. */
  sections: NavSection[];
  hrefFor: (item: NavItem) => string;
  counts?: Record<string, number | undefined>;
  /** The icon rail. */
  collapsed: boolean;
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
  footer?: ReactNode;
  homeHref: string;
  /** Right of the logo; hidden in the rail. */
  aside?: ReactNode;
}

/** The item the current URL belongs to: the longest matching path wins. */
function useActiveItem(sections: NavSection[], hrefFor: (item: NavItem) => string): string | undefined {
  const { pathname } = useLocation();
  let best: { id: string; len: number } | undefined;
  for (const item of sections.flatMap((s) => s.items)) {
    const h = hrefFor(item).replace(/\/+$/, '');
    if ((pathname === h || pathname.startsWith(`${h}/`)) && (!best || h.length > best.len)) best = { id: item.id, len: h.length };
  }
  return best?.id;
}

export function Sidebar({ sections, hrefFor, counts, collapsed, onToggleCollapsed, onNavigate, footer, homeHref, aside }: SidebarProps) {
  const shown = sections.filter((s) => s.items.length);
  const active = useActiveItem(shown, hrefFor);
  const list = useRef<HTMLDivElement>(null);
  const box = useActiveBox(list, '[aria-current="page"]', `${active}|${collapsed}|${shown.map((s) => s.items.length).join()}`);

  return (
    <div className="flex h-full flex-col">
      <div className={cn('flex h-16 shrink-0 items-center gap-2', collapsed ? 'justify-center px-2' : 'px-5')}>
        <Link to={homeHref} onClick={onNavigate} className="flex items-center gap-2 rounded-lg" aria-label="Truplexy home">
          {collapsed ? <LogoMark className="h-6" /> : <BrandMark className="h-[26px]" />}
        </Link>
        {!collapsed && aside && <div className="ml-auto flex items-center gap-2">{aside}</div>}
      </div>

      <nav className={cn('min-h-0 flex-1 overflow-y-auto pb-6 [mask-image:linear-gradient(to_bottom,black_calc(100%-24px),transparent)] [scrollbar-width:none]', collapsed ? 'px-3' : 'px-2.5')} aria-label="Main">
        <div ref={list} className="relative">
          <SlidingHighlight box={box} className="shadow-sm" />
          {shown.map((s, i) => (
            <div key={s.label} className={cn(i > 0 && (collapsed ? 'mt-2' : 'mt-3'))}>
              {collapsed ? (
                i > 0 && <div className="mx-auto mb-2 h-px w-5 bg-line" aria-hidden />
              ) : (
                <p className="mb-1 px-3.5 text-xs font-medium text-ink-faint">{s.label}</p>
              )}
              <ul className="grid gap-0.5" aria-label={s.label}>
                {s.items.map((item) => {
                  const n = counts?.[item.id];
                  return (
                    <li key={item.id}>
                      <SidebarLink
                        to={hrefFor(item)}
                        icon={<item.icon />}
                        label={item.label}
                        count={n}
                        collapsed={collapsed}
                        active={active === item.id}
                        onClick={onNavigate}
                        onMouseEnter={() => void item.prefetch?.()}
                        onFocus={() => void item.prefetch?.()}
                      />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div className={cn('grid shrink-0 gap-1 border-t border-line/70', collapsed ? 'justify-items-center p-3' : 'p-2.5')}>
        {footer}
        {onToggleCollapsed && (
          <Tip content={collapsed ? 'Expand sidebar' : 'Show icons only'} side="right">
            <button type="button" onClick={onToggleCollapsed} className={cn(rowCls, 'text-ink-muted hover:bg-surface hover:text-ink', collapsed ? 'w-10 justify-center' : 'w-full px-3.5')} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
              {!collapsed && 'Collapse'}
            </button>
          </Tip>
        )}
      </div>
    </div>
  );
}

const rowCls = 'group relative flex h-[34px] items-center gap-3 rounded-full text-[0.8125rem] font-medium transition-colors duration-200 [&>svg]:size-[18px] [&>svg]:shrink-0 [@media(pointer:coarse)]:h-11';

/** One row of the sidebar: icon and label, or in the rail the icon with its label as a tooltip. */
export function SidebarLink({
  icon,
  label,
  count,
  collapsed,
  active,
  ...rest
}: Omit<ComponentProps<typeof Link>, 'children' | 'className'> & { icon: ReactNode; label: string; count?: number; collapsed: boolean; active?: boolean }) {
  return (
    <Tip content={count ? `${label} · ${count}` : label} side="right" disabled={!collapsed}>
      <Link
        {...rest}
        aria-current={active ? 'page' : undefined}
        aria-label={collapsed ? (count ? `${label}, ${count} waiting` : label) : undefined}
        className={cn(rowCls, collapsed ? 'mx-auto w-10 justify-center' : 'px-3.5', active ? 'text-btn-ink' : 'text-ink-muted hover:bg-surface hover:text-ink')}
      >
        {icon}
        {!collapsed && <span className="flex-1 truncate">{label}</span>}
        {!collapsed && <Count n={count} tone="accent" className={active ? 'bg-btn-ink/20 text-btn-ink' : undefined} />}
        {collapsed && count ? <Dot pulse className={cn('!absolute right-1.5 top-1.5 size-2', active ? 'text-btn-ink' : 'text-ink')} aria-hidden /> : null}
      </Link>
    </Tip>
  );
}
