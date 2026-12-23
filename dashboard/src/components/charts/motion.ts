import { useEffect, useMemo, useState } from 'react';
import type { AnimationItem } from 'recharts';
import { useMediaQuery } from '@/hooks';

const DURATION = 700;

/** Close to --ease-out-expo. A constant: recharts restarts the animation whenever it gets a new function. */
const easeOut = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(1 - t, 4));

/** Skips to the final shapes, so that during a resize the marks never lag behind the chart. */
const still = <T>(items: ReadonlyArray<AnimationItem<T>> | null): T[] => items?.flatMap((i) => (i.status === 'removed' ? [] : [i.next])) ?? [];

/**
 * Animates a chart's marks when `data` or `key` changes, in step with the rolling numbers, and at no other time:
 * a first draw or a resize also gives recharts new shapes. `marks` goes on each Bar, Line or Area. `moving` is
 * true until they settle.
 *
 * At rest the animation is over in a frame rather than off, because recharts only remembers the shapes to start
 * from once an animation has ended on them. "auto" turns it off for reduced motion.
 */
export function useChartMotion(data: unknown, key = '') {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [seen, setSeen] = useState({ data, key, moving: false });
  if (seen.data !== data || seen.key !== key) setSeen({ data, key, moving: true });
  useEffect(() => {
    if (!seen.moving) return;
    const t = setTimeout(() => setSeen((s) => ({ ...s, moving: false })), DURATION + 100);
    return () => clearTimeout(t);
  }, [seen]);
  const moving = seen.moving && !reduced;
  const marks = useMemo(
    () =>
      ({
        isAnimationActive: 'auto',
        animationDuration: moving ? DURATION : 1,
        animationEasing: easeOut,
        ...(!moving && { animationInterpolateFn: still }),
      }) as const,
    [moving],
  );
  return { moving, marks };
}
