import type { WidgetSettings } from '@/lib/api/types';

/* The chat widget setting (API_REFERENCE.md → "Chat widget (2026-10-26)"): one look for every place the chat is shown. */

/** What the window shows until the business changes it; GET /widget returns the same as `defaults`. */
export const WIDGET_DEFAULTS: WidgetSettings = {
  heading: '',
  subtitle: '',
  greeting: '',
  placeholder: '',
  accent: '#0a0a0a',
  theme: 'light',
  position: 'right',
  show_sources: false,
  details: 'ask',
  suggestions: [],
};

/** The chat button's two colours. The widget writes white on the dark one and ink on the light one. The first is the default. */
export const WIDGET_COLOURS = [
  { id: 'dark', name: 'Dark', hex: '#0a0a0a' },
  { id: 'light', name: 'Light', hex: '#ffffff' },
] as const;

/** Which of the two this code is, if it is one. A colour saved before there were two is neither, and keeps working. */
export const colourPreset = (accent: string) => WIDGET_COLOURS.find((c) => c.hex === accent.trim().toLowerCase());

/** The longest each text may be, in characters. */
export const WIDGET_LIMITS = { heading: 60, subtitle: 100, greeting: 300, placeholder: 80 } as const;

/** How many suggested questions the window shows, and how long each may be. */
export const MAX_SUGGESTIONS = 4;
export const SUGGESTION_LIMIT = 80;

/** The questions as the API keeps them: on one line, trimmed, without empty or repeated ones (ignoring case). */
export function cleanSuggestions(list: readonly string[] = []): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const q = raw.replace(/\s+/g, ' ').trim();
    if (q && !seen.has(q.toLowerCase())) {
      seen.add(q.toLowerCase());
      out.push(q);
    }
  }
  return out;
}

/** The same rules the API applies, so a form can say what is wrong before it asks. */
export function widgetErrors(s: WidgetSettings): Partial<Record<keyof WidgetSettings, string>> {
  const out: Partial<Record<keyof WidgetSettings, string>> = {};
  for (const [key, max] of Object.entries(WIDGET_LIMITS) as [keyof typeof WIDGET_LIMITS, number][]) {
    if ([...s[key].trim()].length > max) out[key] = `Keep this to ${max} characters.`;
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(s.accent.trim())) out.accent = 'Pick a colour, such as #0a0a0a.';
  const questions = cleanSuggestions(s.suggestions);
  if (questions.some((q) => [...q].length > SUGGESTION_LIMIT)) out.suggestions = `Keep each question to ${SUGGESTION_LIMIT} characters.`;
  else if (questions.length > MAX_SUGGESTIONS) out.suggestions = `Keep to ${MAX_SUGGESTIONS} questions.`;
  return out;
}

/** The settings as the API stores them: trimmed, as the form leaves them. */
export const cleanWidget = (s: WidgetSettings): WidgetSettings => ({
  ...s,
  heading: s.heading.trim(),
  subtitle: s.subtitle.trim(),
  greeting: s.greeting.trim(),
  placeholder: s.placeholder.trim(),
  accent: s.accent.trim().toLowerCase(),
  suggestions: cleanSuggestions(s.suggestions),
});

/** The same settings, comparable: what the form would save. */
export const sameWidget = (a: WidgetSettings, b: WidgetSettings) => JSON.stringify(cleanWidget(a)) === JSON.stringify(cleanWidget(b));

/** The settings with the fields that don't pass their rules put back to the defaults, so a half-typed value doesn't break a preview. */
export function previewable(s: WidgetSettings): WidgetSettings {
  const errors = widgetErrors(s);
  const out = { ...cleanWidget(s) } as Record<string, unknown>;
  for (const key of Object.keys(errors) as (keyof WidgetSettings)[]) out[key] = WIDGET_DEFAULTS[key];
  return out as unknown as WidgetSettings;
}
