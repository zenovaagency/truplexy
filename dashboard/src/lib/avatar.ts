/*
 * The generated background behind a person's or business's letters when they have no picture: soft glows of
 * Bubbly's colours (tokens.css) and the Aura pastels. The same seed always gives the same background.
 */

/** The letters' colour, in both themes: the ink of Bubbly's eyes. Every palette colour clears 4.5:1 with it. */
export const AVATAR_INK = '#1d1631';

/**
 * Two base colours, then two glows. Each palette leans to one part of the ramp, so people differ at a glance even
 * at 18px. No deep colours: the letters sit on all of them.
 */
export const AVATAR_PALETTES: readonly (readonly [string, string, string, string])[] = [
  ['#5fc0ff', '#8ad4ff', '#a8f0ff', '#8fb3ff'], // cyan
  ['#7fa6ff', '#a3bfff', '#72c4ff', '#b9b4ff'], // blue
  ['#b794ff', '#cdb2ff', '#a3a8ff', '#e6c8ff'], // violet
  ['#f08cff', '#f9b5ff', '#d49bff', '#ffc4f2'], // lilac
  ['#ff9fc8', '#ffc0da', '#ffb0a8', '#f6a3ff'], // pink
  ['#8ee6e0', '#b4f0ec', '#72c4ff', '#d6fbf0'], // ice
  ['#cfc6f2', '#e6e0fb', '#b4c6ff', '#f3d3f0'], // lavender
  ['#72c4ff', '#c5a6ff', '#a8e4ff', '#f6a3ff'], // Bubbly
  ['#ffc2a8', '#ffb0cc', '#ffe0c4', '#f6a3ff'], // dawn
  ['#8f9bff', '#f39be8', '#a3bfff', '#ffb0cc'], // dusk
];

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

/** A CSS `background`: a sheen, two glows and a base. The gloss is in here, not a box-shadow, which rings use. */
export function avatarBackground(seed: string): string {
  const h = hash(seed);
  const [from, to, glowA, glowB] = AVATAR_PALETTES[h % AVATAR_PALETTES.length]!;
  const angle = ((h >>> 5) & 7) * 45 + 20;
  // One glow on each side, so they never cover each other.
  const ax = ((h >>> 8) & 15) * 2;
  const ay = 45 + ((h >>> 12) & 15) * 4;
  const bx = 70 + ((h >>> 16) & 15) * 2;
  const by = ((h >>> 20) & 15) * 5;
  return [
    'radial-gradient(60% 42% at 32% 10%, rgb(255 255 255 / 0.55), transparent)',
    `radial-gradient(55% 55% at ${ax}% ${ay}%, ${glowA}, transparent)`,
    `radial-gradient(55% 55% at ${bx}% ${by}%, ${glowB}, transparent)`,
    `linear-gradient(${angle}deg, ${from}, ${to})`,
  ].join(', ');
}
