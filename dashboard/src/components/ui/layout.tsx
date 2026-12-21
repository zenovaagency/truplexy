import { Fragment, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router';
import { cn } from '@/lib/cn';
import { Count } from './display';

/* ------------------------------------------------------------------ */
/* Page frame                                                          */
/* ------------------------------------------------------------------ */

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-x-6 gap-y-4', className)}>
      <div className="grid min-w-0 max-w-2xl gap-1">
        {eyebrow && <p className="text-[0.8125rem] font-medium text-ink-faint">{eyebrow}</p>}
        <h1 className="text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[1.75rem]">{title}</h1>
        {description && <p className="text-[0.875rem] text-ink-faint">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Content width and vertical rhythm for a page. */
export function Page({ children, className, wide }: { children: ReactNode; className?: string; wide?: boolean }) {
  return (
    <div className={cn('mx-auto grid w-full gap-5 px-[var(--page-x)] py-6 sm:py-7', wide ? 'max-w-[1600px]' : 'max-w-[1360px]', className)}>
      {children}
    </div>
  );
}

export function Card({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  footer,
  flush,
  id,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  bodyClassName?: string;
  footer?: ReactNode;
  /** No body padding: for tables and lists that run edge to edge. */
  flush?: boolean;
  id?: string;
}) {
  return (
    <section id={id} className={cn('panel flex min-w-0 flex-col', className)}>
      {(title || actions) && (
        <header className={cn('flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pt-5 sm:px-6', flush ? 'pb-4' : 'pb-1')}>
          <div className="grid min-w-0 gap-0.5">
            {title && <h2 className="text-[1.125rem] font-semibold tracking-[-0.02em] text-ink">{title}</h2>}
            {description && <p className="text-[0.8125rem] text-ink-faint">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn('flex-1', !flush && 'p-5 sm:px-6', bodyClassName)}>{children}</div>
      {footer && <footer className="border-t border-line/70 px-5 py-3 sm:px-6">{footer}</footer>}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */

export interface TabItem {
  to: string;
  label: ReactNode;
  icon?: ReactNode;
  count?: number;
  end?: boolean;
  hidden?: boolean;
  /** Overrides when the tab counts as current, for a tab whose pages live under another tab's URL. */
  active?: (pathname: string) => boolean;
}

/** Route-backed sub-navigation: each tab is a URL, so it can be linked and reloaded. */
export function SubNav({ items, className }: { items: TabItem[]; className?: string }) {
  const { pathname } = useLocation();
  return (
    <nav
      className={cn('-mx-[var(--page-x)] overflow-x-auto px-[var(--page-x)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', className)}
      aria-label="Sections"
    >
      <div className="flex min-w-max gap-2 py-0.5">
        {items
          .filter((i) => !i.hidden)
          .map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              end={i.end}
              // NavLink marks a tab current by URL prefix; a tab with its own rule must say so for assistive tech too.
              aria-current={i.active ? (i.active(pathname) ? 'page' : 'false') : undefined}
              className={({ isActive }) =>
                cn('pill [&_svg]:size-4', (i.active ? i.active(pathname) : isActive) && '!bg-btn !text-btn-ink')
              }
            >
              {({ isActive }) => (
                <>
                  {i.icon}
                  {i.label}
                  <Count n={i.count} className={(i.active ? i.active(pathname) : isActive) ? 'bg-btn-ink/20 text-btn-ink' : undefined} />
                </>
              )}
            </NavLink>
          ))}
      </div>
    </nav>
  );
}

/** A compact pill switch for a small set of options (date range, view mode). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = 'sm',
  className,
  label,
  stretch,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; count?: number }[];
  size?: 'xs' | 'sm';
  className?: string;
  label?: string;
  /** Fill the width, options sharing it equally. */
  stretch?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn(stretch ? 'flex w-full' : 'inline-flex', 'max-w-full gap-1 overflow-x-auto rounded-full bg-surface p-1 shadow-[0_0_0_1px_var(--color-line)] [scrollbar-width:none]', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-all [@media(pointer:coarse)]:min-h-9',
            'min-w-fit',
            stretch && 'flex-1 justify-center',
            size === 'xs' ? 'h-[26px] px-3 text-xs' : 'h-[30px] px-3.5 text-[0.8125rem]',
            value === o.value ? 'bg-btn text-btn-ink' : 'text-ink-faint hover:bg-surface-2 hover:text-ink',
          )}
        >
          {o.label}
          <Count n={o.count} className={value === o.value ? 'bg-btn-ink/20 text-btn-ink' : undefined} />
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* DataTable: a table at md and up, stacked cards below.                */
/* ------------------------------------------------------------------ */

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  /** Hide on the card layout (phones). */
  hideOnCard?: boolean;
  /** Hide below lg in the table layout. */
  hideBelowLg?: boolean;
  align?: 'left' | 'right';
}

export function DataTable<T>({
  columns,
  rows,
  getKey,
  onRowClick,
  onRowHover,
  card,
  empty,
  className,
  selectedKey,
  footer,
}: {
  columns: Column<T>[];
  rows: T[];
  getKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  onRowHover?: (row: T) => void;
  /** Custom card for phones; defaults to label/value pairs. */
  card?: (row: T) => ReactNode;
  empty?: ReactNode;
  className?: string;
  selectedKey?: string;
  footer?: ReactNode;
}) {
  if (!rows.length && empty) return <>{empty}</>;
  return (
    <div className={className}>
      <div className="hidden overflow-x-auto px-3 pb-2 md:block">
        <table className="table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={cn(c.hideBelowLg && 'hidden lg:table-cell', c.align === 'right' && 'text-right', c.className)}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const k = getKey(r);
              return (
                <tr
                  key={k}
                  data-clickable={onRowClick ? '' : undefined}
                  aria-selected={selectedKey === k || undefined}
                  className={cn(selectedKey === k && '[&>td]:bg-accent-soft/60')}
                  onClick={onRowClick && ((e) => !(e.target as HTMLElement).closest('button,a,input,select,label') && onRowClick(r))}
                  onMouseEnter={onRowHover && (() => onRowHover(r))}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={cn(c.hideBelowLg && 'hidden lg:table-cell', c.align === 'right' && 'text-right', c.className)}>
                      {c.cell(r)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-line md:hidden">
        {rows.map((r) => (
          <li key={getKey(r)}>
            <div
              role={onRowClick ? 'button' : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              onClick={onRowClick && ((e) => !(e.target as HTMLElement).closest('button,a,input,select,label') && onRowClick(r))}
              onKeyDown={onRowClick && ((e) => e.key === 'Enter' && onRowClick(r))}
              className={cn('block px-4 py-3.5', onRowClick && 'cursor-pointer active:bg-surface-2')}
            >
              {card ? (
                card(r)
              ) : (
                <dl className="grid gap-1.5">
                  {columns
                    .filter((c) => !c.hideOnCard)
                    .map((c, i) =>
                      i === 0 ? (
                        <div key={c.key} className="mb-0.5 font-semibold text-ink">
                          {c.cell(r)}
                        </div>
                      ) : (
                        <Fragment key={c.key}>
                          <div className="flex items-center justify-between gap-3 text-[0.8125rem]">
                            <dt className="mono text-ink-faint">{c.header}</dt>
                            <dd className="min-w-0 text-right text-ink">{c.cell(r)}</dd>
                          </div>
                        </Fragment>
                      ),
                    )}
                </dl>
              )}
            </div>
          </li>
        ))}
      </ul>
      {footer}
    </div>
  );
}

/** "Load more" for cursor-paged lists. */
export function LoadMore({ hasMore, loading, onLoad, shown, total }: { hasMore?: boolean; loading?: boolean; onLoad: () => void; shown?: number; total?: number }) {
  if (!hasMore && !total) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-ink-faint">
      <span>{shown != null && total != null ? `Showing ${shown} of ${total}` : shown != null ? `${shown} shown` : ''}</span>
      {hasMore && (
        <button type="button" className="btn btn-xs btn-ghost" onClick={onLoad} disabled={loading}>
          {loading ? 'Loading…' : 'Load more'}
        </button>
      )}
    </div>
  );
}
