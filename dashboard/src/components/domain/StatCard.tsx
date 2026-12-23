import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Info, Minus } from 'lucide-react';
import { cn } from '@/lib/cn';
import { RollingNumber, Skeleton, Tip } from '@/components/ui';

export interface StatDelta {
  label: string;
  direction: 'up' | 'down' | 'flat';
  tone: 'good' | 'bad' | 'neutral';
  /** What the change is measured against, e.g. "vs previous 30 days". */
  title?: string;
}

/**
 * The change from `prev` to `curr`: relative ("+12%") or, for rates, in percentage points ("+3.1 pts").
 * Undefined when either side is missing, or when a relative change has nothing to compare with.
 */
export function compareStat(
  curr: number | null | undefined,
  prev: number | null | undefined,
  { kind = 'relative', better = 'up', title }: { kind?: 'relative' | 'points'; better?: 'up' | 'down' | 'none'; title?: string } = {},
): StatDelta | undefined {
  if (curr == null || prev == null || Number.isNaN(curr) || Number.isNaN(prev)) return undefined;
  if (kind === 'relative' && prev === 0) return undefined;
  const change = kind === 'points' ? (curr - prev) * 100 : ((curr - prev) / Math.abs(prev)) * 100;
  const flat = Math.abs(change) < (kind === 'points' ? 0.1 : 0.5);
  const direction = flat ? 'flat' : change > 0 ? 'up' : 'down';
  const tone = flat || better === 'none' ? 'neutral' : direction === better ? 'good' : 'bad';
  const size = Math.abs(change);
  const label = flat
    ? 'No change'
    : kind === 'points'
      ? `${change > 0 ? '+' : '−'}${size.toFixed(1)} pts`
      : `${change > 0 ? '+' : '−'}${size >= 10 ? Math.round(size) : size.toFixed(1)}%`;
  return { label, direction, tone, title };
}

/** A headline number: label, value, one line of context, an optional change, and an optional meter. */
export function StatCard({
  label,
  value,
  delta,
  sub,
  icon,
  meter,
  info,
  loading,
  tone,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  delta?: StatDelta;
  sub?: ReactNode;
  icon?: ReactNode;
  /** A 0–1 fill shown as a thin bar along the bottom. */
  meter?: number;
  info?: string;
  loading?: boolean;
  tone?: 'warn' | 'danger';
  className?: string;
}) {
  return (
    <div className={cn('panel relative flex h-full min-h-[148px] flex-col gap-4 overflow-hidden p-5', className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="flex items-center gap-1.5 pt-1 text-[0.9375rem] font-medium tracking-[-0.01em] text-ink">
          {label}
          {info && (
            <Tip content={info}>
              <button type="button" className="text-ink-faint hover:text-ink [@media(pointer:coarse)]:min-h-0" aria-label="About this number">
                <Info className="size-3.5" />
              </button>
            </Tip>
          )}
        </p>
        {icon && (
          <span
            className={cn(
              'grid size-10 shrink-0 place-items-center rounded-full bg-btn text-btn-ink [&_svg]:size-[18px]',
              tone === 'warn' && 'bg-warn text-white dark:text-paper',
              tone === 'danger' && 'bg-danger text-white dark:text-paper',
            )}
          >
            {icon}
          </span>
        )}
      </div>
      {loading ? (
        <div className="mt-auto grid gap-2">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-3.5 w-40" />
        </div>
      ) : (
        <div className="mt-auto grid gap-1.5">
          <div className="flex flex-wrap items-start gap-x-1.5 gap-y-1">
            <p className={cn('text-[2rem] font-semibold leading-none tracking-[-0.035em] tabular-nums text-ink', tone === 'warn' && 'text-warn', tone === 'danger' && 'text-danger')}>
              {typeof value === 'string' ? <RollingNumber value={value} /> : value}
            </p>
            {delta && <DeltaPill delta={delta} />}
          </div>
          {sub && <p className="line-clamp-2 text-xs text-ink-faint">{sub}</p>}
        </div>
      )}
      {meter !== undefined && !loading && (
        <div className="-mt-1 h-2 w-full overflow-hidden rounded-full bg-surface">
          <div
            className={cn('h-full rounded-full bg-[var(--chart-1)] transition-[width] duration-700 ease-[var(--ease-out-expo)]', tone === 'warn' && 'bg-warn', tone === 'danger' && 'bg-danger')}
            style={{ width: `${Math.min(100, Math.max(1, meter * 100))}%` }}
          />
        </div>
      )}
    </div>
  );
}

function DeltaPill({ delta }: { delta: StatDelta }) {
  const Icon = delta.direction === 'up' ? ArrowUpRight : delta.direction === 'down' ? ArrowDownRight : Minus;
  return (
    <span
      title={delta.title}
      aria-label={delta.title ? `${delta.label} ${delta.title}` : delta.label}
      className={cn(
        'inline-flex -translate-y-1 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-2xs font-semibold tabular-nums',
        delta.tone === 'good' && 'bg-resolved-soft text-resolved',
        delta.tone === 'bad' && 'bg-danger-soft text-danger',
        delta.tone === 'neutral' && 'bg-surface-2 text-ink-muted',
      )}
    >
      <Icon className="size-3" aria-hidden />
      {delta.label}
    </span>
  );
}
