import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { LEGAL } from '../data/legal';
import { SOON_CHANNELS, channel, listNames } from '../data/channels';
import { PAGES, connection } from '../data/channel-pages';
import { LIVE_IDS, SETUP } from '../data/channel-setup';
import { COMMON_TROUBLESHOOTING, DOC_IDS, GUIDES, availability, stepText } from '../data/setup-guides';
import { langsFor } from '../data/snippets';
import { PRICED, TRIAL_DAYS } from '../data/pricing';
import { CHAT_API_ENDPOINTS, CUSTOMER_RULES } from '../../dashboard/src/features/integrations/snippets/chat-api';
import { LANG_LABEL } from '../../dashboard/src/features/integrations/snippets/types';

/**
 * /llms-full.txt: the channel pages and setup guides as one markdown file, for
 * assistants that read a single document instead of crawling. Built from the
 * same data as the pages, so it says what they say. Code samples stay on the
 * guides, which are linked.
 */
const abs = (path: string) => new URL(path, SITE.url).href;
/** Site links in the copy, made absolute. */
const md = (s: string) => s.replace(/\]\((\/[^)]*)\)/g, (_, path) => `](${abs(path)})`);
const bullets = (items: readonly string[]) => items.map((i) => `- ${md(i)}`);
const numbered = (items: readonly string[]) => items.map((i, n) => `${n + 1}. ${md(i)}`);

export const GET: APIRoute = () => {
  const plans = PRICED.map((p) => `${p.name} $${p.price.monthly}/month`).join(', ');

  const channels = LIVE_IDS.flatMap((id) => {
    const page = PAGES[id];
    const how = SETUP[id];
    const plan = availability(page.planLabel);
    return [
      `## ${channel(id).name}`,
      '',
      `Page: ${abs(`/channels/${id}`)}`,
      '',
      page.summary,
      '',
      `### ${how.question}`,
      '',
      how.answer,
      '',
      `- Plans: ${plan.text}${plan.detail ? ` (${plan.detail})` : ''}`,
      `- How it connects: ${connection(id).how}`,
      `- Setup effort: ${how.effort}`,
      `- Customers recognised by: ${page.recognisedBy}`,
      `- Your team replies from: ${page.teamRepliesFrom}`,
      '',
      '### Setup',
      '',
      ...numbered(how.steps.map(([title, text]) => `${title}. ${text}`)),
      '',
      '### Limits',
      '',
      ...bullets(how.limits),
      '',
      '### Questions',
      '',
      ...page.faq.flatMap(([q, a]) => [`**${q}** ${a}`, '']),
    ];
  });

  const guides = DOC_IDS.flatMap((id) => {
    const g = GUIDES[id];
    const plan = availability(g.planLabel);
    const langs = id === 'wordpress' ? [] : langsFor(id).map((l) => LANG_LABEL[l]);
    return [
      `## Setup guide: ${g.name}`,
      '',
      `Page: ${abs(`/docs/${id}`)}`,
      '',
      g.summary,
      '',
      `- Plans: ${plan.text}${plan.detail ? ` (${plan.detail})` : ''}`,
      ...(langs.length ? [`- Sample code on the page: ${langs.join(', ')}`] : []),
      ...g.needs.map((n) => `- You need: ${n}`),
      '',
      ...numbered(g.steps.map((s) => (typeof s === 'string' ? s : `${stepText(s)} \`${s.code}\``))),
      '',
      ...(id === 'api'
        ? ['### Endpoints', '', ...CHAT_API_ENDPOINTS.map(([method, path, , what]) => `- \`${method} ${path}\`: ${what}`), '', '### Customer identity', '', ...bullets(CUSTOMER_RULES), '']
        : []),
      '### Troubleshooting',
      '',
      ...g.troubleshooting.map(([problem, fix]) => `- ${problem}: ${md(fix)}`),
      ...(g.kind === 'customer' ? COMMON_TROUBLESHOOTING.map(([problem, fix]) => `- ${problem}: ${md(fix)}`) : []),
      '',
    ];
  });

  const body = [
    `# ${SITE.name}: channels and setup`,
    '',
    `> ${SITE.description}`,
    '',
    `${SITE.name} is made by ${LEGAL.entity}. Plans: ${plans}, plus Enterprise on request; Starter and Pro start with a ${TRIAL_DAYS}-day free trial. A shorter map of the whole site is at ${abs('/llms.txt')}.`,
    '',
    `Channels that work today: ${listNames(LIVE_IDS.map(channel))}.${SOON_CHANNELS.length ? ` Coming soon, and not available yet: ${listNames(SOON_CHANNELS)}.` : ''}`,
    '',
    ...channels,
    '## Setup guide: Website chat SDK',
    '',
    `Page: ${abs('/docs/web-sdk')}`,
    '',
    'Every attribute, event, label, CSS variable and server option of the chat widget, with recipes for each framework.',
    '',
    ...guides,
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
