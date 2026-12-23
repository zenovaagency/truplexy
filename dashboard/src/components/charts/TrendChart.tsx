import { createContext, useContext, useId, useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, matchByDataKey, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis, type BarShapeProps, type TooltipContentProps } from 'recharts';
import { formatDay } from '@/lib/format';
import { useChartMotion } from './motion';

export interface Series {
  key: string;
  label: string;
  /** Categorical slot 1–4, in fixed order (see --chart-* in app.css). */
  slot: 1 | 2 | 3 | 4;
}

export interface TrendChartProps {
  data: readonly object[];
  series: Series[];
  /** Field holding the YYYY-MM-DD day. */
  x?: string;
  format?: (n: number) => string;
  height?: number;
  kind?: 'area' | 'bar';
  stacked?: boolean;
}

const AXIS = { stroke: 'var(--color-ink-faint)', fontSize: 11, tickLine: false, axisLine: false } as const;
const plain = (n: number) => n.toLocaleString();
const MARGIN = { top: 8, right: 4, left: -8, bottom: 0 };
const color = (slot: number) => `var(--chart-${slot})`;
/** Shade alone is a weak cue, so each line slot also has its own stroke. */
const DASH: Record<number, string | undefined> = { 1: undefined, 2: '6 4', 3: '2 3', 4: '10 4' };

function ChartTooltip({ active, payload, label, series, format }: TooltipContentProps & { series: Series[]; format: (n: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-[160px] frost rounded-[14px] px-3.5 py-2.5 text-xs">
      <p className="mb-1.5 text-ink-faint">{typeof label === 'string' ? formatDay(label) : label}</p>
      <ul className="grid gap-1">
        {series.map((s) => {
          const p = payload.find((x) => x.dataKey === s.key);
          if (!p) return null;
          return (
            <li key={s.key} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-ink-muted">
                <span className="size-2 rounded-full" style={{ background: color(s.slot) }} />
                {s.label}
              </span>
              <span className="font-semibold tabular-nums text-ink">{format(Number(p.value ?? 0))}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * The highlighted day, and whether its value shows. A context rather than props: recharts rebuilds and re-animates
 * every bar when <Bar> renders again, so a hover mustn't reach it.
 */
const LitDay = createContext<{ day: unknown; tag: boolean }>({ day: undefined, tag: false });

/** A bar of a one-series chart: ink on the highlighted day, white otherwise. */
function DayBar({ x: field, slot, bar }: { x: string; slot: number; bar: BarShapeProps }) {
  const lit = useContext(LitDay).day === (bar.payload as Record<string, unknown> | undefined)?.[field];
  return (
    <Rectangle
      x={bar.x}
      y={bar.y}
      width={bar.width}
      height={bar.height}
      radius={[10, 10, 10, 10]}
      fill={lit ? color(slot) : 'var(--bar-rest)'}
      stroke={lit ? 'none' : 'var(--bar-rest-line)'}
      strokeWidth={1}
      isAnimationActive={false}
    />
  );
}

/** The value tag above the highlighted bar: a small white pill, as on the reference charts. */
function BarTag({ day, x, y, width, value, format }: { day: unknown; x?: number | string; y?: number | string; width?: number | string; value?: unknown; format: (n: number) => string }) {
  const lit = useContext(LitDay);
  if (!lit.tag || lit.day !== day) return null;
  const cx = Number(x) + Number(width) / 2;
  const top = Number(y) + 6;
  const text = format(Number(value ?? 0));
  const w = Math.max(24, text.length * 6.6 + 12);
  return (
    <g pointerEvents="none" className="animate-fade-in">
      <rect x={cx - w / 2} y={top} width={w} height={20} rx={7} fill="var(--color-surface)" />
      <text x={cx} y={top + 14} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--color-ink)" className="tabular-nums">
        {text}
      </text>
    </g>
  );
}

/**
 * A daily trend on one y-axis. Hover shows every series for that day.
 * One-series bar charts follow the dashboard's look: rounded white bars, with the hovered day
 * (or, at rest, the busiest one) in ink and labelled.
 */
export default function TrendChart({ data, series, x = 'date', format = plain, height = 240, kind = 'area', stacked }: TrendChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const { moving, marks } = useChartMotion(data, series.map((s) => s.key).join());
  // A day stays the same bar when the range changes. Areas keep matching by position: by day, the line would fold over itself.
  const byDay = useMemo(() => matchByDataKey(x), [x]);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  // Small values (a few cents a day) need fractional ticks in their own format.
  const max = Math.max(0, ...data.flatMap((d) => series.map((s) => Number((d as Record<string, unknown>)[s.key]) || 0)));
  const small = max > 0 && max < 5;
  const single = kind === 'bar' && series.length === 1 && !stacked;
  const dayOf = (i: number) => (data[i] as Record<string, unknown> | undefined)?.[x];
  const values = single ? data.map((d) => Number((d as Record<string, unknown>)[series[0].key]) || 0) : [];
  const peak = values.length ? values.indexOf(Math.max(...values)) : -1;
  const day = dayOf(moving ? peak : (hover ?? peak));
  const lit = useMemo(() => ({ day, tag: !moving }), [day, moving]);
  // Kept between renders, so a hover only redraws what reads LitDay. The key isn't the series: another metric reshapes these bars.
  const only = series[0];
  const dayBars = useMemo(
    () =>
      single && only ? (
        <Bar
          key="single"
          dataKey={only.key}
          name={only.label}
          maxBarSize={44}
          minPointSize={6}
          shape={(bar: BarShapeProps) => <DayBar x={x} slot={only.slot} bar={bar} />}
          animationMatchBy={byDay}
          {...marks}
        >
          <LabelList
            dataKey={only.key}
            content={(p) => <BarTag day={dayOf(p.index ?? -1)} x={p.x} y={p.y} width={p.width} value={p.value} format={format} />}
          />
        </Bar>
      ) : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `series` is usually a new array each time: its fields are what matter
    [single, only?.key, only?.label, only?.slot, x, byDay, marks, format, data],
  );
  // Kept for the same reason: new axis props make recharts lay the bars out again.
  const names = JSON.stringify(series);
  const common = useMemo(
    () => (
      <>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="4 4" />
        <XAxis dataKey={x} {...AXIS} tickFormatter={(d: string) => formatDay(d)} minTickGap={28} tickMargin={10} />
        <YAxis {...AXIS} width={small ? 52 : 44} tickFormatter={(n: number) => (small ? format(n) : compactTick(n))} allowDecimals={small} />
        <Tooltip
          cursor={kind === 'area' ? { stroke: 'var(--color-line-strong)', strokeWidth: 1 } : false}
          content={(p) => <ChartTooltip {...(p as TooltipContentProps)} series={JSON.parse(names) as Series[]} format={format} />}
        />
      </>
    ),
    [x, small, format, kind, names],
  );
  return (
    <LitDay value={lit}>
      <div style={{ height }} className="w-full [&_.recharts-surface]:overflow-visible">
        <ResponsiveContainer width="100%" height="100%">
          {kind === 'bar' ? (
            <BarChart
              data={data as object[]}
              margin={MARGIN}
              barCategoryGap={single ? '18%' : '22%'}
              onMouseMove={(st) => single && !moving && setHover(typeof st?.activeTooltipIndex === 'number' ? st.activeTooltipIndex : st?.activeTooltipIndex != null ? Number(st.activeTooltipIndex) : null)}
              onMouseLeave={() => setHover(null)}
            >
              {common}
              {series.map((s, i) =>
                single ? (
                  dayBars
                ) : (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.label}
                    stackId={stacked ? 'a' : undefined}
                    fill={color(s.slot)}
                    radius={!stacked || i === series.length - 1 ? [6, 6, 0, 0] : 0}
                    stroke="var(--color-surface)"
                    strokeWidth={stacked ? 1 : 0}
                    maxBarSize={22}
                    animationMatchBy={byDay}
                    {...marks}
                  />
                ),
              )}
            </BarChart>
          ) : (
            <AreaChart data={data as object[]} margin={MARGIN}>
              <defs>
                {series.map((s) => (
                  <linearGradient key={s.key} id={`fill-${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color(s.slot)} stopOpacity={stacked ? 0.14 : s.slot === 1 ? 0.12 : 0} />
                    <stop offset="100%" stopColor={color(s.slot)} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              {common}
              {series.map((s) => (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stackId={stacked ? 'a' : undefined}
                  stroke={color(s.slot)}
                  strokeWidth={2}
                  strokeDasharray={DASH[s.slot]}
                  fill={`url(#fill-${uid}-${s.key})`}
                  activeDot={{ r: 5, strokeWidth: 3, stroke: 'var(--color-surface)' }}
                  dot={false}
                  {...marks}
                />
              ))}
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </LitDay>
  );
}

function compactTick(n: number) {
  if (Math.abs(n) >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (Math.abs(n) >= 1e3) return `${+(n / 1e3).toFixed(1)}k`;
  return String(Math.round(n * 100) / 100);
}
