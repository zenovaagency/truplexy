import { isLive, type ChannelId } from './channels';
import { INBOX, STORE_CHAT } from './demo';

/**
 * Sample data for the hero's dashboard (islands/dashboard-demo): the Overview,
 * Knowledge base and Integrations pages. Its tickets are INBOX in demo.ts.
 *
 * Every number that appears twice is counted or calculated here, so the pages
 * agree with each other. Dates and times are fixed words: the page is
 * prerendered, so anything read from the clock would be out of date.
 */

export const BUSINESS = STORE_CHAT.store;
export const BOT = 'Store assistant';
/** The teammate whose dashboard this is. */
export const ME = 'Priya Nair';

const open = INBOX.filter((t) => t.ticketStatus === 'open');

export const COUNTS = {
  open: open.length,
  unassigned: open.filter((t) => !t.assignee).length,
  needsReply: open.filter((t) => t.needsReply).length,
  /** Conversations the assistant flagged that nobody has picked up. */
  handoffs: open.filter((t) => t.escalation === 'waiting' && !t.assignee).length,
};

/* ------------------------------------------------------------------ *
 * Overview: the last 7 days.
 * ------------------------------------------------------------------ */
const conversations = { aiOnly: 241, handedOff: 34, escalated: 11 };
const total = conversations.aiOnly + conversations.handedOff + conversations.escalated;
const aiReplies = 858;

/** AI requests a day. */
export const REQUESTS: { day: string; n: number }[] = [
  { day: 'Tue', n: 118 },
  { day: 'Wed', n: 131 },
  { day: 'Thu', n: 142 },
  { day: 'Fri', n: 126 },
  { day: 'Sat', n: 98 },
  { day: 'Sun', n: 107 },
  { day: 'Mon', n: 156 },
];

/** The Pro plan's monthly AI replies: keep in step with data/pricing.ts. */
export const REPLIES = { used: 3412, limit: 12500 };

export const OVERVIEW = {
  conversations: total,
  handedOff: conversations.handedOff,
  escalated: conversations.escalated,
  aiOnly: conversations.aiOnly,
  resolvedByAi: Math.round((conversations.aiOnly / total) * 100),
  aiReplies,
  perConversation: (aiReplies / total).toFixed(1),
  requests: REQUESTS.reduce((sum, d) => sum + d.n, 0),
  ticketsOpened: conversations.handedOff + conversations.escalated,
  ticketsClosed: 41,
};

/* ------------------------------------------------------------------ *
 * Knowledge base.
 * ------------------------------------------------------------------ */
export interface DemoDoc {
  title: string;
  /** Second line: the file's name, or where the text came from. */
  source: string;
  kind: 'file' | 'article' | 'web' | 'ticket';
  /** 0–1 while it is still being read; absent once indexed. */
  progress?: number;
  passages: number;
  size: string;
  updated: string;
}

export const DOCS: DemoDoc[] = [
  { title: 'Winter size guide', source: 'winter-size-guide.docx', kind: 'file', progress: 0.62, passages: 77, size: '180 KB', updated: 'Just now' },
  { title: 'Product catalog', source: 'loom-and-lane-catalog.pdf', kind: 'file', passages: 412, size: '2.7 MB', updated: '2 hours ago' },
  { title: 'Returns and refunds', source: 'Article', kind: 'article', passages: 6, size: '4.2 KB', updated: 'Yesterday' },
  { title: 'Shipping and delivery times', source: 'From loomandlane.example', kind: 'web', passages: 9, size: '6.8 KB', updated: '2 days ago' },
  { title: 'Can sleeves be altered?', source: 'From a ticket', kind: 'ticket', passages: 1, size: '640 B', updated: '3 days ago' },
  { title: 'Caring for linen', source: 'Article', kind: 'article', passages: 3, size: '1.9 KB', updated: '5 days ago' },
  { title: 'International orders', source: 'From loomandlane.example', kind: 'web', passages: 5, size: '3.1 KB', updated: '6 days ago' },
];

/** The table shows the newest; the Pro plan's 1,000 per bot is in data/pricing.ts. */
export const DOC_TOTAL = { used: 48, limit: 1000 };

/* ------------------------------------------------------------------ *
 * Integrations: the channels the sample tickets come from.
 * ------------------------------------------------------------------ */
export interface DemoChannel {
  id: ChannelId;
  name: string;
  detail: string;
  open: number;
  tickets: number;
  /** Chat keys; none for platforms Truplexy connects to itself. */
  keys?: number;
}

const openOn = (id: ChannelId) => open.filter((t) => t.channel === id).length;

export const CONNECTED: DemoChannel[] = [
  { id: 'whatsapp', name: 'WhatsApp support line', detail: 'WhatsApp · +1 415 555 0134', tickets: 96 },
  { id: 'web', name: 'Storefront chat', detail: 'Website · loomandlane.example', tickets: 141, keys: 1 },
  { id: 'instagram', name: 'Loom & Lane', detail: 'Instagram · @loomandlane', tickets: 73 },
  { id: 'messenger', name: 'Loom & Lane Page', detail: 'Messenger · Facebook Page', tickets: 38 },
  { id: 'email', name: 'Support inbox', detail: 'Email · help@loomandlane.example', tickets: 64, keys: 1 },
  { id: 'discord', name: 'Loom & Lane community', detail: 'Discord · Truplexy bot', tickets: 22 },
  { id: 'telegram', name: 'Order updates', detail: 'Telegram · @loomandlane_bot', tickets: 19, keys: 1 },
].map((c) => ({ ...c, id: c.id as ChannelId, open: openOn(c.id as ChannelId) }));

/* Honesty guard, as in demo.ts: only live channels, and every ticket's channel is a connected one. */
for (const c of CONNECTED) {
  if (!isLive(c.id)) throw new Error(`The hero's dashboard shows "${c.id}", which is not live. Use a live channel or mark it live in channels.ts.`);
}
for (const t of INBOX) {
  if (!CONNECTED.some((c) => c.id === t.channel)) throw new Error(`Sample ticket "${t.id}" is on "${t.channel}", which the hero's Integrations page doesn't list.`);
}
