/**
 * Google Analytics 4 and Microsoft Clarity, behind the same consent as the Meta Pixel
 * (ConsentBanner.astro). Nothing here runs, and neither google nor clarity.ms is contacted,
 * until the visitor accepts and the matching ID is set (PUBLIC_GA_ID / PUBLIC_CLARITY_ID).
 * Keep in step with dashboard/src/lib/analytics.ts.
 */
import Clarity from '@microsoft/clarity';

export type AnalyticsIds = { gtm?: string; ga?: string; clarity?: string };

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let gaLoaded = false;
let gtmLoaded = false;
let clarityLoaded = false;

/** Loads whichever tools have an ID. Safe to call again. */
export function loadAnalytics({ gtm, ga, clarity }: AnalyticsIds): void {
  if (gtm) {
    // Tag Manager replaces the direct GA4 tag: the GA4 tag lives in the container.
    if (!gtmLoaded) {
      gtmLoaded = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
      window.gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied' });
      window.gtag('consent', 'update', { analytics_storage: 'granted', ad_storage: 'denied' });
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      const s = document.createElement('script');
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`;
      document.head.appendChild(s);
    } else window.gtag?.('consent', 'update', { analytics_storage: 'granted' });
  } else if (ga && !gaLoaded) {
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      // gtag.js reads the Arguments object itself, not an array.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied' });
    window.gtag('set', 'linker', { domains: ['truplexy.com', 'app.truplexy.com'] });
    window.gtag('config', ga, { anonymize_ip: true, allow_google_signals: false });
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga)}`;
    document.head.appendChild(s);
  } else if (ga && window.gtag) {
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
  }
  if (clarity && !clarityLoaded) {
    clarityLoaded = true;
    Clarity.init(clarity);
    Clarity.consentV2({ ad_Storage: 'denied', analytics_Storage: 'granted' });
  } else if (clarity && clarityLoaded) {
    Clarity.consentV2({ ad_Storage: 'denied', analytics_Storage: 'granted' });
  }
}

/** Sends a GA4 event, only if GA is running. */
export function trackEvent(name: string, params?: Record<string, unknown>): void {
  window.gtag?.('event', name, params);
}

/** Withdrawn consent: stop collecting and remove the first-party cookies both tools set. */
export function revokeAnalytics(): void {
  window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
  if (clarityLoaded) {
    Clarity.consentV2({ ad_Storage: 'denied', analytics_Storage: 'denied' });
    Clarity.consent(false);
  }
  const host = location.hostname.replace(/^www\./, '');
  const names = document.cookie
    .split(';')
    .map((c) => c.split('=')[0].trim())
    .filter((n) => n === '_ga' || n.startsWith('_ga_') || n === '_gid' || n === '_clck' || n === '_clsk' || n === 'CLID' || n === 'MUID' || n === 'ANONCHK' || n === 'SM');
  for (const name of names) {
    document.cookie = `${name}=; Max-Age=0; path=/`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=${location.hostname}`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=.${host}`;
  }
}
