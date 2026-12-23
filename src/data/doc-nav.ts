/**
 * The documentation's own map: every guide in reading order, and the sections
 * of each. The sidebar, the pages and the search box on /docs all read it, so
 * a section renamed here is renamed everywhere.
 */
import { channel } from './channels';
import { codeTabs, webhookTabs } from './snippets';
import { DOC_GROUPS, GUIDES, docsHref, type DocId } from './setup-guides';

export type DocPageId = DocId | 'web';

const WEB = { name: 'Website chat SDK', blurb: 'A chat widget for any site, with one route on your server. Every option, event and framework.' };

export const docEntry = (id: DocPageId): { name: string; blurb: string; href: string } => {
  const { name, blurb } = id === 'web' ? WEB : GUIDES[id];
  return { name, blurb, href: docsHref(id) };
};

/** Every guide, in the order the sidebar lists them. */
export const DOC_ORDER: DocPageId[] = DOC_GROUPS.flatMap((g) => g.ids);

const WEB_TOC: [string, string][] = [
  ['how', 'How it works'],
  ['key', '1. Issue a chat key'],
  ['route', '2. Add the route'],
  ['widget', '3. Add the widget'],
  ['customers', 'Customer identity'],
  ['chat-api', 'Server chat API'],
  ['pictures', 'Pictures'],
  ['customise', 'Customise'],
  ['api', 'JavaScript API'],
  ['headless', 'Build your own UI'],
  ['server', 'Server options'],
  ['security', 'Security'],
  ['protocol', 'Protocol'],
  ['troubleshooting', 'Troubleshooting'],
];

export const docPlatformHeading = (id: DocId) => (GUIDES[id].kind === 'widget' ? '2. Install the plugin' : `2. Set up ${channel(id).name}`);

/** [anchor id, label] of each section on a guide. */
export function docToc(id: DocPageId): [string, string][] {
  if (id === 'web') return WEB_TOC;
  const { kind } = GUIDES[id];
  const isApi = id === 'api';
  const isHooks = id === 'webhooks';
  const isWordPress = id === 'wordpress';
  const relays = kind === 'customer';
  const code = codeTabs(id);
  const hooks = webhookTabs(id);
  const platformHeading = docPlatformHeading(id);
  const toc: [string, string][] = [['before', 'Before you start']];
  if (isHooks) {
    toc.push(['setup', '1. Create the webhook'], ['events', 'Events'], ['delivery', 'Delivery'], ['verify', 'Verify the signature'], ['receiver', 'A receiver']);
  } else {
    toc.push(['key', '1. Issue a chat key']);
    if (isApi) {
      toc.push(['calls', '2. Call the chat API'], ['code', '3. Add the server code'], ['status', 'Reading the reply'], ['pictures', 'Send pictures'], ['custom-channel', 'Build a custom channel']);
    } else {
      toc.push(['platform', platformHeading]);
      if (code.length) toc.push(['code', kind === 'widget' ? 'The plugin' : '3. Add the server code']);
      if (hooks.length) toc.push(['replies', '4. Send team replies back']);
      else if (kind === 'widget') toc.push(['replies', 'Your team’s replies']);
      if (isWordPress) toc.push(['woocommerce', 'WooCommerce stores']);
    }
    if (relays || isApi) toc.push(['identity', 'Customer identity']);
  }
  toc.push(['try', 'Test it'], ['how', 'How it works'], ['troubleshooting', 'Troubleshooting'], ['next', 'Next steps']);
  return toc;
}
