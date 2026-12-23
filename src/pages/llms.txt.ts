import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { LEGAL } from '../data/legal';
import { channel } from '../data/channels';
import { OVERVIEW_IDS, PAGES } from '../data/channel-pages';
import { DOC_IDS, GUIDES } from '../data/setup-guides';
import { PRICED, TRIAL_DAYS } from '../data/pricing';
import { SOLUTIONS, SOLUTION_IDS } from '../data/solutions';
import { postsNewestFirst } from '../data/blog';
import { COMPARES, COMPARE_IDS } from '../data/compare';

/**
 * /llms.txt: a plain-markdown map of the site for AI assistants and answer
 * engines (https://llmstxt.org). Built from the same data as the pages, so it
 * can't drift from them. It describes only what the site already says.
 */
const link = (title: string, path: string, note: string) => `- [${title}](${new URL(path, SITE.url).href}): ${note}`;

export const GET: APIRoute = () => {
  const plans = PRICED.map((p) => `${p.name} $${p.price.monthly}/month`).join(', ');
  const body = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    `${SITE.name} is an independent AI customer support platform from ${LEGAL.entity}. It is not Perplexity AI and is not affiliated with Perplexity. ` +
      `Plans: ${plans}, plus Enterprise on request; Starter and Pro start with a ${TRIAL_DAYS}-day free trial.`,
    '',
    `The channel and setup documentation in one file: ${new URL('/llms-full.txt', SITE.url).href}`,
    '',
    '## Product',
    link('Home', '/', 'What Truplexy is and how it works'),
    link('About', '/about', 'What Truplexy is, who it is for, what it does, who makes it and how it handles data'),
    link('Pricing', '/pricing', 'Plans and what each includes'),
    link('Channels', '/channels', 'Every channel Truplexy works on'),
    link('Changelog', '/changelog', 'What changed and when'),
    link('Book a demo', SITE.demoUrl, 'Talk to the team'),
    '',
    '## Channels',
    ...OVERVIEW_IDS.map((id) => {
      const ch = channel(id);
      return link(ch.name, `/channels/${id}`, `${PAGES[id].blurb}${ch.status === 'soon' ? ' (coming soon)' : ''}`);
    }),
    '',
    '## Use cases',
    link('All use cases', '/solutions', 'What Truplexy does for each job, and what to know first'),
    ...SOLUTION_IDS.map((id) => link(SOLUTIONS[id].name, `/solutions/${id}`, SOLUTIONS[id].blurb)),
    '',
    '## Guides',
    link('All guides', '/blog', 'Step-by-step guides, limits included'),
    ...postsNewestFirst.map((p) => link(p.title, `/blog/${p.slug}`, p.description)),
    '',
    '## Comparisons',
    ...COMPARE_IDS.map((id) => link(COMPARES[id].heading, `/compare/${id}`, COMPARES[id].blurb)),
    '',
    '## Documentation',
    link('Documentation', '/docs', 'Quickstart, core concepts and every setup guide'),
    link('Website chat SDK', '/docs/web-sdk', 'Add the chat widget to any website'),
    ...DOC_IDS.map((id) => link(GUIDES[id].name, `/docs/${id}`, GUIDES[id].blurb)),
    '',
    '## Legal',
    link('Privacy policy', '/privacy', 'How personal data is handled'),
    link('Terms of service', '/terms', 'The terms of using Truplexy'),
    link('Refund policy', '/refunds', 'When and how refunds work'),
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
