import { describe, expect, it } from 'vitest';
import { formatRelativeShort } from './format';

describe('formatRelativeShort', () => {
  const now = new Date(2026, 11, 22, 12).getTime();
  const ago = (seconds: number) => formatRelativeShort(new Date(now - seconds * 1000).toISOString(), now);

  it('steps from now to minutes, hours and days', () => {
    expect(ago(44)).toBe('now');
    expect(ago(45)).toBe('1m');
    expect(ago(3599)).toBe('59m');
    expect(ago(3600)).toBe('1h');
    expect(ago(86_399)).toBe('23h');
    expect(ago(86_400)).toBe('1d');
    expect(ago(7 * 86_400 - 1)).toBe('6d');
  });

  it('is a date after a week, with the year only when it is another one', () => {
    expect(ago(7 * 86_400)).toBe('Dec 15');
    expect(ago(365 * 86_400)).toBe('Dec 22, 2025');
  });

  it('is a dash without a date', () => expect(formatRelativeShort(undefined)).toBe('—'));
});
