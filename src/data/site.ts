/**
 * Site-wide facts. Everything marked PLACEHOLDER is a stand-in until the real
 * value is confirmed — search the repo for "PLACEHOLDER" before launch.
 * `url` is the one place the domain is set: astro.config.mjs (`site`),
 * canonical URLs, robots.txt and the sitemap all read it.
 */
const email = 'hello@truplexy.com'; // PLACEHOLDER — real inbox

export const SITE = {
  name: 'Truplexy',
  url: 'https://truplexy.com',
  title: 'Truplexy — AI Customer Support. Every Channel, One Platform.',
  // Search snippet: kept under 160 characters so it isn't cut off. verify:seo checks the length.
  description:
    'Truplexy is an AI customer support platform: a human-like assistant on website chat, WhatsApp, Instagram, Messenger and more, with one inbox for your team.',
  // Link previews get their own copy, written to be read in a feed rather than a results page.
  ogDescription:
    'Put a human-like AI assistant on every channel your customers use, and manage every conversation from one inbox. Try Starter or Pro free for 7 days.',
  twitterDescription:
    'AI support on every channel, one inbox for your team, and a person when it matters. Try Starter or Pro free for 7 days.',
  tagline: 'Every channel. One platform.',
  email,
  // Official profiles. Linked from the footer and listed as `sameAs` in the Organization JSON-LD (Base.astro).
  social: {
    youtube: 'https://www.youtube.com/@truplexy',
    facebook: 'https://www.facebook.com/truplexy',
  },
  // The dashboard, served by the `dashboard` service in vercel.json.
  dashboardUrl: 'https://app.truplexy.com',
  // Create an account in the dashboard. Plan buttons use `signupHref` (pricing.ts) to carry a plan through.
  signupUrl: 'https://app.truplexy.com/sign-in?mode=signup',
  // "Book a demo" and "Contact sales" open /demo: a request form, plus a
  // booking calendar when PUBLIC_BOOKING_URL is set (see src/pages/demo.astro).
  demoUrl: '/demo',
  salesUrl: '/demo?topic=sales',
  // The promo film in the section after the hero, self-hosted from public/video
  // (the original export lives in media-src/, gitignored). Also on YouTube: qjrp1T6W1x0.
  // The poster is drawn for it (`npm run poster`), with room for the play button in the middle.
  promoVideo: {
    src: '/video/truplexy-promo',
    poster: '/video/truplexy-promo-poster.webp',
    title: 'Introducing Truplexy',
    duration: '1:05',
  },
} as const;

export interface NavLink {
  label: string;
  href: string;
  blurb?: string;
}

/** What Truplexy does, as sections of the home page. */
export const PRODUCT_LINKS: NavLink[] = [
  { label: 'Human-like AI', href: '#features', blurb: 'Replies with the right tone, and no canned loops' },
  { label: 'Smart handoff', href: '#handoff', blurb: 'Your team steps in with the conversation and context' },
  { label: 'How it works', href: '#how-it-works', blurb: 'Add your knowledge, connect a channel, go live' },
];

export const DOCS_LINKS: NavLink[] = [
  { label: 'Documentation', href: '/docs', blurb: 'Setup guides for every channel' },
  { label: 'Quickstart', href: '/docs#quickstart', blurb: 'From sign-up to first reply' },
  { label: 'Website chat SDK', href: '/docs/web-sdk', blurb: 'A chat widget for any site' },
  { label: 'REST API', href: '/docs/api', blurb: 'Connect a platform of your own' },
  { label: 'Webhooks', href: '/docs/webhooks', blurb: 'Signed events when your team replies' },
  { label: 'Use cases', href: '/solutions', blurb: 'What Truplexy does, and what to know first' },
  { label: 'Blog', href: '/blog', blurb: 'Step-by-step guides, limits included' },
  { label: 'Compare', href: '/compare', blurb: 'How Truplexy differs, stated plainly' },
];

export const CHANGELOG_HREF = '/changelog';

export type NavMenu = 'product' | 'channels' | 'resources';

/**
 * The nav bar. A menu opens a dropdown; `match` lists the paths that mark
 * the item as the current section.
 */
export const NAV: { label: string; href: string; menu?: NavMenu; match: string[] }[] = [
  { label: 'Product', href: '/', menu: 'product', match: [] },
  { label: 'Channels', href: '/channels', menu: 'channels', match: ['/channels'] },
  { label: 'Resources', href: '/docs', menu: 'resources', match: ['/docs', '/solutions', '/blog', '/compare', CHANGELOG_HREF] },
  { label: 'Pricing', href: '/pricing', match: ['/pricing'] },
];

/** The site's main pages, for flat lists (404). */
export const PAGES: NavLink[] = [
  { label: 'Channels', href: '/channels' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Docs', href: '/docs' },
  { label: 'Changelog', href: CHANGELOG_HREF },
];

/**
 * Resolves a link for the page it's rendered on. Section anchors only
 * exist on the home page, so everywhere else they point back to it.
 */
export function navHref(href: string, onHome: boolean) {
  return href.startsWith('#') && !onHome ? `/${href}` : href;
}

/**
 * The link preview image, drawn by scripts/og-card.html (`npm run og`). Social
 * sites keep a copy per address: raise `v` when the picture changes, so they
 * fetch the new one.
 */
export const OG_IMAGE = '/og-card.png?v=2';
export const OG_IMAGE_ALT =
  'Truplexy: Support your customers 24/7. A human-like AI assistant on every channel, and one platform for your team, beside the chat widget answering a shopper.';
