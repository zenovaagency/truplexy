const trim = (s: string) => s.replace(/\/+$/, '');

/** Browser-safe configuration. See .env.example. */
export const env = {
  apiBaseUrl: trim(import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/v3'),
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '',
  dashboardUrl: trim(import.meta.env.VITE_DASHBOARD_URL || window.location.origin),
  useMocks: import.meta.env.VITE_USE_MOCKS === 'true',
  /** Cloudflare Turnstile site key (public). Empty means no human check is shown. */
  turnstileSiteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY || '',
  /** Meta Pixel ID (public). Empty means no Pixel and no consent banner. Used on the sign-in / sign-up page only. */
  metaPixelId: (import.meta.env.VITE_META_PIXEL_ID || '').trim(),
  /** Google Analytics 4 measurement ID (G-XXXX) and Clarity project ID (public). Empty means off. Sign-in / sign-up page only, after consent. */
  gtmId: (import.meta.env.VITE_GTM_ID || '').trim(),
  gaId: (import.meta.env.VITE_GA_ID || '').trim(),
  clarityId: (import.meta.env.VITE_CLARITY_ID || '').trim(),
  /** The site's checkout page, on the domain Paddle approved. It opens `?_ptxn=` transactions. */
  payUrl: trim(import.meta.env.VITE_PAY_PAGE_URL || 'https://truplexy.com/pay'),
} as const;

export const authConfigured = env.useMocks || Boolean(env.supabaseUrl && env.supabaseKey);
