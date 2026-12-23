import { useEffect, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/cn';

/** One piece of the drawn value: a digit on its reel, or text that stays put (a comma, "$", " ms"). */
interface Column {
  key: string;
  digit?: number;
  text?: string;
  /** Joined after the first draw, so it slides in. */
  entering?: boolean;
  /** No longer part of the value: slides out, then goes. */
  leaving?: boolean;
  /** Counts this digit's changes; its parity restarts the blur. */
  turn: number;
}

interface Roll {
  value: string;
  columns: Column[];
  moving: boolean;
}

/** The roll, plus the ripple across a long value. The CSS side is .roll in app.css. */
const SETTLE_MS = 1100;

/**
 * Splits a formatted value into columns. Digits are keyed by their place around the decimal point, so
 * from "987" to "1,234" the ones stay the ones; in "3h 20m" each number counts for itself.
 */
export function toColumns(value: string): Column[] {
  const out: Column[] = [];
  let at = 0;
  let n = 0;
  const text = (s: string) => s && out.push({ key: `t${n}:${s}`, text: s, turn: 0 });
  for (const m of value.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    text(value.slice(at, m.index));
    const [whole = '', fraction] = m[0].split('.');
    let place = whole.replace(/,/g, '').length;
    for (const c of whole) {
      if (c === ',') out.push({ key: `n${n}:c${place}`, text: c, turn: 0 });
      else out.push({ key: `n${n}:i${--place}`, digit: Number(c), turn: 0 });
    }
    if (fraction) {
      out.push({ key: `n${n}:dot`, text: '.', turn: 0 });
      [...fraction].forEach((c, i) => out.push({ key: `n${n}:f${i}`, digit: Number(c), turn: 0 }));
    }
    at = m.index + m[0].length;
    n++;
  }
  text(value.slice(at));
  return out;
}

/** The next set of columns, with the ones that just left still in place so they can slide out. */
export function advance(prev: Roll, value: string): Roll {
  const before = new Map(prev.columns.map((c) => [c.key, c]));
  const columns = toColumns(value).map((c): Column => {
    const old = before.get(c.key);
    if (!old) return { ...c, entering: true };
    return { ...c, entering: old.entering, turn: old.turn + (old.digit === c.digit ? 0 : 1) };
  });
  const live = new Set(columns.map((c) => c.key));
  // Right to left, so each one lands before the neighbour it used to precede.
  for (let i = prev.columns.length - 1; i >= 0; i--) {
    const old = prev.columns[i]!;
    if (live.has(old.key)) continue;
    const next = prev.columns[i + 1];
    const to = next ? columns.findIndex((c) => c.key === next.key) : columns.length;
    columns.splice(to, 0, { ...old, leaving: true });
  }
  return { value, columns, moving: true };
}

const settle = (r: Roll): Roll => ({
  ...r,
  moving: false,
  columns: r.columns.filter((c) => !c.leaving).map((c) => (c.entering ? { ...c, entering: false } : c)),
});

/**
 * A formatted number whose digits roll to their new value when it changes, like the prices on the
 * marketing site. It appears without rolling. Text with no digits ("—", "Unlimited") is left as it is.
 */
export function RollingNumber({ value, className }: { value: string; className?: string }) {
  if (!/\d/.test(value)) return className ? <span className={className}>{value}</span> : <>{value}</>;
  return <Reels value={value} className={className} />;
}

function Reels({ value, className }: { value: string; className?: string }) {
  const [roll, setRoll] = useState<Roll>(() => ({ value, columns: toColumns(value), moving: false }));
  if (roll.value !== value) setRoll(advance(roll, value));

  useEffect(() => {
    if (!roll.moving) return;
    const t = setTimeout(() => setRoll(settle), SETTLE_MS);
    return () => clearTimeout(t);
  }, [roll.moving, roll.value]);

  // The columns are drawn in CSS, so the page's text (and a screen reader) holds only the real value.
  return (
    <span className={cn('roll', className)}>
      <span className="sr-only">{value}</span>
      {roll.columns.map((c, i) => (
        <span
          key={c.key}
          aria-hidden
          className="roll-col"
          data-entering={c.entering || undefined}
          data-leaving={c.leaving || undefined}
          style={{ '--col': i } as CSSProperties}
        >
          {c.digit === undefined ? (
            <span className="roll-text" data-text={c.text} />
          ) : (
            <span className="roll-reel">
              <span className="roll-strip" data-turn={c.turn ? (c.turn % 2 ? 'odd' : 'even') : undefined} style={{ '--d': c.digit } as CSSProperties} />
            </span>
          )}
        </span>
      ))}
    </span>
  );
}
