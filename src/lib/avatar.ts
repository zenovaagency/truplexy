/*
 * The generated background behind a person's or business's letters when they have no picture: a soft tint that shifts
 * gently from light to a little deeper. The same seed always gives the same one.
 *
 * Shared with the dashboard (dashboard/src/lib/avatar.ts re-exports it), so a name looks the same in both. Keep it free
 * of imports.
 */

/** The letters' colour, in both themes: the ink of Bubbly's eyes. Every tint clears 4.5:1 with it. */
export const AVATAR_INK = '#1d1631';

/** Light and deeper end of each tint. */
export const AVATAR_TINTS = {
  sky: ['#e3f2ff', '#b5daff'],
  blue: ['#e5ebff', '#bccbff'],
  violet: ['#efe8ff', '#d0c0ff'],
  lilac: ['#fae8ff', '#ecc3fa'],
  pink: ['#ffe8f1', '#ffc3da'],
  peach: ['#ffefe2', '#ffd0ae'],
  sand: ['#fdf4d9', '#f3dc9d'],
  sage: ['#eaf6e4', '#c3e3b6'],
  mint: ['#e0f7f1', '#aee3d5'],
  slate: ['#eceef5', '#c9cfe0'],
} as const satisfies Record<string, readonly [string, string]>;

export type AvatarTint = keyof typeof AVATAR_TINTS;

/** FNV-1a with a final mix, so near-identical names (and anagrams) land far apart. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** What identifies someone here: their name, as some lists know nothing else, then their email. */
export const avatarSeed = (name?: string | null, email?: string | null) => (name?.trim() || email?.trim() || '?').toLowerCase();

/** A tint as a CSS `background`. */
export const tintBackground = (tint: AvatarTint): string => `linear-gradient(160deg, ${AVATAR_TINTS[tint].join(', ')})`;

const NAMES = Object.keys(AVATAR_TINTS) as AvatarTint[];

/** The tint for a seed, as a CSS `background`. */
export const avatarBackground = (seed: string): string => tintBackground(NAMES[hash(seed) % NAMES.length]!);
