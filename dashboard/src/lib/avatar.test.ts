import { describe, expect, it } from 'vitest';
import { AVATAR_INK, AVATAR_PALETTES, avatarBackground, avatarSeed } from './avatar';

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

describe('generated avatar backgrounds', () => {
  it('are the same every time for the same person, however the name is typed', () => {
    expect(avatarBackground(avatarSeed('Ann Lee'))).toBe(avatarBackground(avatarSeed('  ann lee ')));
  });

  it('go by name first, so lists that only know a name agree with those that know the email', () => {
    expect(avatarSeed('Ann Lee', 'ann@acme.test')).toBe(avatarSeed('Ann Lee'));
    expect(avatarSeed('', 'Ann@acme.test')).toBe('ann@acme.test');
    expect(avatarSeed(null, null)).toBe('?');
  });

  it('differ for anagrams and spread over the palettes', () => {
    expect(avatarBackground('amy')).not.toBe(avatarBackground('may'));
    const seeds = Array.from({ length: 200 }, (_, i) => `person ${i}`);
    expect(new Set(seeds.map(avatarBackground)).size).toBeGreaterThan(190);
    const bases = new Set(seeds.map((s) => avatarBackground(s).split('linear-gradient(')[1]!.replace(/^\d+deg, /, '')));
    expect(bases.size).toBe(AVATAR_PALETTES.length);
  });

  it('keep the letters readable on every palette colour', () => {
    for (const c of AVATAR_PALETTES.flat()) expect(contrast(c, AVATAR_INK), c).toBeGreaterThanOrEqual(4.5);
  });
});
