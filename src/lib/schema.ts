import { SITE } from '../data/site';

/**
 * JSON-LD nodes added to a page's shared @graph (Base.astro `schema` prop).
 * They only restate what the page visibly is; no dates, ratings or authors
 * are invented.
 */

/** A setup guide or API reference. Tied to the page's WebPage node and the Organization by @id. */
export function techArticle(headline: string, path: string, description: string): Record<string, unknown> {
  const url = new URL(path, SITE.url).href;
  return {
    '@type': 'TechArticle',
    '@id': `${url}#article`,
    headline,
    description,
    url,
    inLanguage: 'en',
    mainEntityOfPage: { '@id': `${url}#webpage` },
    isPartOf: { '@id': `${SITE.url}/#website` },
    author: { '@id': `${SITE.url}/#org` },
    publisher: { '@id': `${SITE.url}/#org` },
    image: new URL('/og-card.png', SITE.url).href,
  };
}

/** A visible list of pages, in the order the page shows them. */
export function itemList(path: string, name: string, items: readonly { name: string; path: string }[]): Record<string, unknown> {
  return {
    '@type': 'ItemList',
    '@id': `${new URL(path, SITE.url).href}#list`,
    name,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: new URL(it.path, SITE.url).href })),
  };
}

/** The questions a page shows, word for word. Only for pages where every question and answer is visible. */
export function faqPage(path: string, faq: readonly (readonly [question: string, answer: string])[]): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    '@id': `${new URL(path, SITE.url).href}#faq`,
    mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
}

/** The promo film on the home page. `uploadDate` is the date it was first published (ISO 8601 with a timezone, e.g. 2026-11-04T08:49:03Z). */
export function promoVideoObject(uploadDate: string): Record<string, unknown> {
  const v = SITE.promoVideo;
  return {
    '@type': 'VideoObject',
    '@id': `${SITE.url}/#promo-video`,
    name: v.title,
    description: `A ${v.duration} introduction to ${SITE.name}: ${SITE.tagline} A human-like AI assistant on every channel, and one platform for your team.`,
    thumbnailUrl: new URL(v.poster, SITE.url).href,
    contentUrl: new URL(`${v.src}.mp4`, SITE.url).href,
    duration: 'PT1M5S',
    uploadDate,
    inLanguage: 'en',
    publisher: { '@id': `${SITE.url}/#org` },
  };
}

/** A blog article. Authored by the organization; dates are ISO 8601 with a timezone. */
export function blogPosting(post: { slug: string; title: string; description: string; published: string; updated?: string }): Record<string, unknown> {
  const url = new URL(`/blog/${post.slug}`, SITE.url).href;
  return {
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: post.title,
    description: post.description,
    url,
    inLanguage: 'en',
    datePublished: post.published,
    dateModified: post.updated ?? post.published,
    mainEntityOfPage: { '@id': `${url}#webpage` },
    author: { '@id': `${SITE.url}/#org` },
    publisher: { '@id': `${SITE.url}/#org` },
    image: new URL('/og-card.png', SITE.url).href,
  };
}
