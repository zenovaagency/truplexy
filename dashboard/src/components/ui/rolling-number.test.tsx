import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RollingNumber } from './rolling-number';

let root: Root;
let box: HTMLDivElement;

beforeEach(() => {
  vi.useFakeTimers();
  box = document.createElement('div');
  document.body.append(box);
  root = createRoot(box);
});
afterEach(async () => {
  await act(async () => root.unmount());
  box.remove();
  vi.useRealTimers();
});

const show = (value: string) => act(async () => root.render(<RollingNumber value={value} />));
const settle = () => act(async () => void vi.advanceTimersByTime(2000));
const cols = (sel = '') => [...box.querySelectorAll<HTMLElement>(`.roll-col${sel}`)];
/** What the columns draw, read back from the CSS hooks. */
const drawn = (sel = '') =>
  cols(sel)
    .map((c) => c.querySelector<HTMLElement>('.roll-text')?.dataset.text ?? c.querySelector<HTMLElement>('.roll-strip')!.style.getPropertyValue('--d'))
    .join('');

describe('RollingNumber', () => {
  it('draws the value without animating it, and reads as plain text', async () => {
    await show('$1,234.50');
    expect(box.textContent).toBe('$1,234.50');
    expect(drawn()).toBe('$1,234.50');
    expect(box.querySelector('[data-entering], [data-leaving], [data-turn]')).toBeNull();
  });

  it.each([
    ['987', '1,234', '1,'],
    ['1,234', '987', ''],
    ['850 ms', '1.20 s', '.20 s'],
    ['9.5%', '10.2%', '1'],
    ['3h 20m', '2d 4h', 'd h'],
  ])('goes from %s to %s, adding only the columns that are new', async (from, to, added) => {
    await show(from);
    await show(to);
    expect(box.textContent).toBe(to);
    expect(drawn(':not([data-leaving])')).toBe(to);
    expect(drawn('[data-entering]')).toBe(added);
    await settle();
    expect(drawn()).toBe(to);
    expect(cols('[data-entering], [data-leaving]')).toHaveLength(0);
  });

  it('keeps the ones digit in place when the number grows', async () => {
    await show('987');
    const ones = cols().at(-1);
    await show('1,234');
    expect(cols().at(-1)).toBe(ones);
  });

  it('restarts the blur on each change, only on digits that change', async () => {
    await show('15');
    const turns = () => cols().map((c) => c.querySelector<HTMLElement>('.roll-strip')!.dataset.turn);
    await show('16');
    expect(turns()).toEqual([undefined, 'odd']);
    await show('17');
    expect(turns()).toEqual([undefined, 'even']);
  });

  it('ends on the last value when it changes mid-roll', async () => {
    await show('90');
    await show('1,204');
    await show('7');
    await show('350');
    expect(drawn(':not([data-leaving])')).toBe('350');
    await settle();
    expect(drawn()).toBe('350');
  });

  it('leaves text without digits alone, both ways', async () => {
    await show('—');
    expect(box.innerHTML).toBe('—');
    await show('12');
    expect(box.textContent).toBe('12');
    await show('Unlimited');
    expect(box.innerHTML).toBe('Unlimited');
  });
});
