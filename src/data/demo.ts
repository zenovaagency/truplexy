import { isLive, type ChannelId } from './channels';

/**
 * Every sample conversation on the page, from one fictional cast, so the
 * stories link up across sections: Sarah's address change is a ticket in the
 * hero's dashboard, and Daniel's billing issue there is the handoff example.
 * The dashboard's other pages are in dashboard-demo.ts.
 *
 * All people, orders and businesses here are fictional.
 */

export type Speaker = 'customer' | 'ai' | 'agent';

export interface Msg {
  from: Speaker;
  channel: ChannelId;
  text: string;
  time?: string;
  /** Display name for human agents. */
  author?: string;
  /** An internal note: shown to the team only, never sent to the customer. */
  note?: boolean;
  /** Day label for the transcript's day separators ("Today", "Tue"). */
  day?: string;
}

/* ------------------------------------------------------------------ *
 * Hero — one order, two channels, twenty minutes apart.
 * ------------------------------------------------------------------ */
export const HERO = {
  customer: 'Sarah Miller',
  first: {
    channel: 'web' as const,
    label: 'Website chat',
    messages: [
      { from: 'customer', channel: 'web', time: '1:02 PM', text: "Hey, I'm trying to change my delivery address." },
      { from: 'ai', channel: 'web', time: '1:02 PM', text: 'Sure. I can help with that. Has the order already been dispatched?' },
      { from: 'customer', channel: 'web', time: '1:03 PM', text: 'Not yet.' },
      { from: 'ai', channel: 'web', time: '1:03 PM', text: "Good — order #4821 is still at the warehouse, so there's time. What's the new address?" },
    ] satisfies Msg[],
  },
  gap: '20 minutes later',
  second: {
    channel: 'telegram' as const,
    label: 'Telegram',
    messages: [
      { from: 'customer', channel: 'telegram', time: '1:23 PM', text: "I'm back. The new address is 14 Elm Street." },
      { from: 'ai', channel: 'telegram', time: '1:23 PM', text: "Got it — we're continuing with the same order. I've updated the delivery address for #4821 to 14 Elm Street." },
    ] satisfies Msg[],
  },
  memory: ['Order #4821', 'Address change', 'Not dispatched'],
};

/* ------------------------------------------------------------------ *
 * Continuous support — one day, played as a loop. The day runs from
 * 6 AM to 6 AM, so the moments are in playback order and the overnight
 * one comes last.
 * ------------------------------------------------------------------ */
export type TeamState = 'online' | 'busy' | 'offline';

export interface DayMoment {
  id: 'morning' | 'handoff' | 'busy' | 'evening' | 'overnight';
  time: string;
  /** Hour of the day it happens, 0–24. */
  hour: number;
  team: TeamState;
  /** What Truplexy did with the conversation. */
  state: 'resolved' | 'handoff' | 'queued';
  channel: ChannelId;
  customer: string;
  title: string;
  outcome: string;
  messages: Msg[];
  /** What travels with the conversation when a person takes over. */
  packet?: { label: string; value: string }[];
  /** A closing line under the conversation, e.g. a follow-up waiting for the team. */
  note?: string;
}

export const BUSINESS_HOURS = { start: 9, end: 18 } as const;

export const DAY: DayMoment[] = [
  {
    id: 'morning',
    time: '9:42 AM',
    hour: 9.7,
    team: 'online',
    state: 'resolved',
    channel: 'instagram',
    customer: 'Chloe Dubois',
    title: 'A routine question, answered at once',
    outcome: 'Resolved by Truplexy. Nobody on the team had to stop what they were doing.',
    messages: [
      { from: 'customer', channel: 'instagram', text: 'Is the Atlas Jacket back in Medium?' },
      { from: 'ai', channel: 'instagram', text: 'It is — Medium came back in this morning, in Black and Olive. Want me to hold one for you?' },
      { from: 'customer', channel: 'instagram', text: 'Black, please!' },
      { from: 'ai', channel: 'instagram', text: 'Done. A Black Medium is on hold for you until tomorrow evening.' },
    ],
  },
  {
    id: 'handoff',
    time: '1:18 PM',
    hour: 13.3,
    team: 'online',
    state: 'handoff',
    channel: 'web',
    customer: 'Daniel Park',
    title: 'A billing dispute needs a person',
    outcome: 'Handed to Priya on billing, with everything she needs attached.',
    messages: [
      { from: 'customer', channel: 'web', time: '1:16 PM', text: 'I was charged twice for September.' },
      { from: 'ai', channel: 'web', time: '1:16 PM', text: 'Sorry about that — I can see both charges. I’m bringing in billing to review the refund.' },
      { from: 'agent', channel: 'web', time: '1:19 PM', author: 'Priya · Billing', text: 'Hi Daniel — I can see the duplicate charge. I’ve started your refund.' },
    ],
    packet: [
      { label: 'Customer', value: 'Daniel Park · Pro subscription' },
      { label: 'History', value: 'Website → Telegram, 6 messages' },
      { label: 'Intent', value: 'Refund a duplicate charge' },
      { label: 'Previous actions', value: 'Account verified · both charges located' },
      { label: 'Suggested next step', value: 'Approve refund of the second charge' },
    ],
  },
  {
    id: 'busy',
    time: '3:50 PM',
    hour: 15.83,
    team: 'busy',
    state: 'resolved',
    channel: 'telegram',
    customer: 'Farhan Ali',
    title: 'Every agent busy, no queue',
    outcome: 'Handled while the whole team was with other customers.',
    messages: [
      { from: 'customer', channel: 'telegram', text: 'Can I swap my shirt for a Large?' },
      { from: 'ai', channel: 'telegram', text: 'Yes. I’ve set up the exchange — the courier brings the Large on Friday and collects the Medium.' },
      { from: 'customer', channel: 'telegram', text: 'Perfect, thanks.' },
    ],
  },
  {
    id: 'evening',
    time: '7:45 PM',
    hour: 19.75,
    team: 'offline',
    state: 'queued',
    channel: 'whatsapp',
    customer: 'Lucas Martin',
    title: 'Team offline, customer still answered',
    outcome: 'Answered straight away. The bulk quote waits for the team, with a summary.',
    messages: [
      { from: 'customer', channel: 'whatsapp', time: '7:45 PM', text: 'Do you deliver to Chicago? And is there a discount on 20 jackets?' },
      { from: 'ai', channel: 'whatsapp', time: '7:45 PM', text: 'Yes — Chicago takes 2–3 days. Bulk pricing is our team’s call, so I’ve passed it on for 9 AM.' },
    ],
    note: 'Waiting for the team at 9 AM · summary attached',
  },
  {
    id: 'overnight',
    time: '2:30 AM',
    hour: 2.5,
    team: 'offline',
    state: 'resolved',
    channel: 'messenger',
    customer: 'Leo Fischer',
    title: 'Overnight, from another time zone',
    outcome: 'Resolved by Truplexy while your team was asleep.',
    messages: [
      { from: 'customer', channel: 'messenger', text: 'Hi from Berlin — do you ship to Germany?' },
      { from: 'ai', channel: 'messenger', text: 'We do. International orders arrive in 7–10 business days, tracked all the way.' },
      { from: 'customer', channel: 'messenger', text: 'Great, ordering now.' },
    ],
  },
];

/* ------------------------------------------------------------------ *
 * Try it — a scripted chat with the sample store. The visitor taps a
 * question; each answer can light up what Truplexy now knows.
 * ------------------------------------------------------------------ */
export type ChatLine =
  | { from: 'ai' | 'agent'; text: string; author?: string }
  | { from: 'event'; text: string };

export interface ChatNode {
  /** The button label, and what the customer says. */
  ask: string;
  replies: ChatLine[];
  learns: { key: string; value: string }[];
  /** Follow-up questions offered after this one. */
  next: string[];
  /** A person joins; the scripted conversation ends here. */
  handoff?: boolean;
}

export interface StoreChat {
  store: string;
  channel: ChannelId;
  greeting: string;
  starters: string[];
  /** Offered at every step until someone from the team has joined. */
  person: string;
  nodes: Record<string, ChatNode>;
}

export const STORE_CHAT: StoreChat = {
  store: 'Loom & Lane',
  channel: 'web',
  greeting: 'Hi! I’m the Loom & Lane assistant. Ask me about an order, a product or a return — and I can bring in our team at any point.',
  starters: ['order', 'jacket', 'returns', 'charged'],
  person: 'person',
  nodes: {
    order: {
      ask: 'Where’s my order?',
      replies: [{ from: 'ai', text: 'Order #5107 — two linen shirts — is packed and leaves our warehouse this afternoon. It should reach you on Thursday.' }],
      learns: [
        { key: 'Order', value: '#5107 · packed, not dispatched' },
        { key: 'Intent', value: 'Track an order' },
      ],
      next: ['address', 'updates'],
    },
    address: {
      ask: 'Can I change the delivery address?',
      replies: [{ from: 'ai', text: 'Good timing — #5107 hasn’t left yet, so I can still change it. What’s the new address?' }],
      learns: [{ key: 'Intent', value: 'Change delivery address' }],
      next: ['newAddress'],
    },
    newAddress: {
      ask: '27 Oak Avenue, Apt 4B.',
      replies: [{ from: 'ai', text: 'Done. #5107 will go to 27 Oak Avenue, Apt 4B, and it’s still on track for Thursday.' }],
      learns: [
        { key: 'Address', value: 'Updated · Oak Avenue' },
        { key: 'Order', value: '#5107 · address changed before dispatch' },
      ],
      next: ['updates'],
    },
    updates: {
      ask: 'Can you message me when it ships?',
      replies: [{ from: 'ai', text: 'Of course. I’ll message you right here when it ships, and again on delivery day.' }],
      learns: [{ key: 'Updates', value: 'On · this chat' }],
      next: [],
    },
    jacket: {
      ask: 'Do you have the Atlas Jacket in black?',
      replies: [{ from: 'ai', text: 'We do — the Atlas Jacket comes in Black, sizes S to XL. Want help picking a size?' }],
      learns: [
        { key: 'Product', value: 'Atlas Jacket · Black' },
        { key: 'Intent', value: 'Purchase' },
      ],
      next: ['fit', 'sleeves'],
    },
    fit: {
      ask: 'Does Medium fit true to size?',
      replies: [{ from: 'ai', text: 'Medium fits true to size. If you like layering underneath, most people go one size up.' }],
      learns: [{ key: 'Preference', value: 'Size Medium' }],
      next: ['sleeves'],
    },
    sleeves: {
      ask: 'Could the sleeves be shortened?',
      replies: [
        { from: 'ai', text: 'That’s one for our tailoring team. I’ve passed them everything we’ve discussed, so you won’t need to repeat it.' },
        { from: 'event', text: 'Maya · Tailoring joined · full thread attached' },
        { from: 'agent', author: 'Maya · Tailoring', text: 'Hi! Atlas Jacket in Black — got it. How much shorter would you like the sleeves?' },
      ],
      learns: [
        { key: 'Intent', value: 'Purchase · alteration' },
        { key: 'Handoff', value: 'Maya · Tailoring' },
      ],
      next: [],
      handoff: true,
    },
    returns: {
      ask: 'What’s your return policy?',
      replies: [{ from: 'ai', text: 'You have 30 days from delivery to return anything unworn with the tags on. Returns are free anywhere in the US.' }],
      learns: [{ key: 'Intent', value: 'Return an item' }],
      next: ['startReturn'],
    },
    startReturn: {
      ask: 'I’d like to return my last order.',
      replies: [{ from: 'ai', text: 'No problem. That’s order #4977, the Harbor Tee in M. I’ve emailed you a free return label — drop it at any courier point.' }],
      learns: [
        { key: 'Order', value: '#4977 · return started' },
        { key: 'Return', value: 'Label sent by email' },
      ],
      next: [],
    },
    charged: {
      ask: 'I was charged twice.',
      replies: [
        { from: 'ai', text: 'Sorry about that. I can see two identical charges on your last order. Refunds need a quick review, so I’m bringing in billing now.' },
        { from: 'event', text: 'Priya · Billing joined · full thread attached' },
        { from: 'agent', author: 'Priya · Billing', text: 'Hi! I can see the duplicate charge. I’ve started the refund — it’ll be back on your card in 3–5 business days.' },
      ],
      learns: [
        { key: 'Intent', value: 'Refund a duplicate charge' },
        { key: 'Handoff', value: 'Priya · Billing' },
      ],
      next: [],
      handoff: true,
    },
    person: {
      ask: 'Can I talk to a person?',
      replies: [
        { from: 'ai', text: 'Of course. I’m bringing in someone from our team now. They’ll see this whole conversation, so you won’t need to repeat anything.' },
        { from: 'event', text: 'Alex · Support joined · full thread attached' },
        { from: 'agent', author: 'Alex · Support', text: 'Hi, I’m Alex. I’ve read through everything so far — how can I help?' },
      ],
      learns: [{ key: 'Handoff', value: 'Alex · Support' }],
      next: [],
      handoff: true,
    },
  },
};

/* ------------------------------------------------------------------ *
 * Unified inbox.
 * ------------------------------------------------------------------ */
export type InboxStatus = 'ai' | 'qualified' | 'resolved' | 'human';

export const STATUS_LABEL: Record<InboxStatus, string> = {
  ai: 'AI handling',
  qualified: 'Qualified',
  resolved: 'Resolved',
  human: 'Human handoff',
};

/** The dashboard's ticket vocabulary, mirrored here for the hero's Tickets page. */
export type TicketStatus = 'open' | 'closed';
/**
 * Whether a person is needed or has the conversation. `waiting`: the assistant asked for a person and
 * keeps replying. `taken_over`: a person has it and the assistant is paused. Lists call both "Escalated".
 */
export type TicketEscalation = 'waiting' | 'taken_over';

export interface InboxThread {
  id: string;
  name: string;
  /** The ticket's subject line, as it reads in the dashboard's list. */
  subject: string;
  ticketStatus: TicketStatus;
  escalation?: TicketEscalation;
  /** Who owns the ticket; absent when unassigned. */
  assignee?: string;
  /** The customer is waiting for an answer from the team. */
  needsReply: boolean;
  category?: 'Orders' | 'Billing';
  /** A ticket is one conversation, on one channel. */
  channel: ChannelId;
  updated: string;
  messages: Msg[];
}

/** The same thread's lines, stamped with the ticket's channel and a day. */
const on = (channel: ChannelId, day: string, lines: Omit<Msg, 'channel' | 'day'>[]): Msg[] => lines.map((l) => ({ ...l, channel, day }));

/** Newest first, as the dashboard lists them. It is just after 9 AM in the sample. */
export const INBOX: InboxThread[] = [
  {
    id: 'lucas',
    name: 'Lucas Martin',
    subject: 'Bulk price for 20 jackets',
    ticketStatus: 'open',
    escalation: 'waiting',
    needsReply: true,
    channel: 'whatsapp',
    updated: '2m',
    messages: [
      ...on('whatsapp', 'Yesterday', [
        { from: 'customer', time: '7:45 PM', text: 'Do you deliver to Chicago? And is there a discount on 20 jackets?' },
        { from: 'ai', time: '7:45 PM', text: 'Yes, Chicago takes 2–3 days. Bulk pricing is our team’s call, so I’ve passed it on for 9 AM.' },
      ]),
      ...on('whatsapp', 'Today', [
        { from: 'customer', time: '9:02 AM', text: 'Morning! Any news on the quote?' },
        { from: 'customer', time: '9:02 AM', text: 'We need 12 Medium and 8 Large, all in Black.' },
        { from: 'ai', time: '9:02 AM', text: 'Thanks, I’ve added the sizes for the team. Someone will reply here with a price this morning.' },
      ]),
    ],
  },
  {
    id: 'chloe',
    name: 'Chloe Dubois',
    subject: 'Is the Atlas Jacket back in Medium?',
    ticketStatus: 'open',
    needsReply: false,
    channel: 'instagram',
    updated: '9m',
    messages: on('instagram', 'Today', [
      { from: 'customer', time: '8:54 AM', text: 'Is the Atlas Jacket back in Medium?' },
      { from: 'ai', time: '8:54 AM', text: 'It is. Medium came back in this morning, in Black and Olive. Want me to hold one for you?' },
      { from: 'customer', time: '8:55 AM', text: 'Black, please!' },
      { from: 'ai', time: '8:55 AM', text: 'Done. A Black Medium is on hold for you until tomorrow evening.' },
    ]),
  },
  {
    id: 'daniel',
    name: 'Daniel Park',
    subject: 'Charged twice for September',
    ticketStatus: 'open',
    escalation: 'taken_over',
    assignee: 'Priya Nair',
    needsReply: true,
    category: 'Billing',
    channel: 'web',
    updated: '24m',
    messages: [
      ...on('web', 'Yesterday', [
        { from: 'customer', time: '4:16 PM', text: 'I was charged twice for September.' },
        { from: 'ai', time: '4:16 PM', text: "Sorry about that. I can see two identical charges on 1 September. Refunds need a quick review from our billing team — I'm bringing them in now with everything we've covered." },
        { from: 'agent', time: '4:19 PM', author: 'Priya · Billing', text: "Hi Daniel — I can see the duplicate September charge. I've started the refund; it should be back on your card in 3–5 business days." },
        { from: 'agent', time: '4:20 PM', author: 'Priya · Billing', note: true, text: 'Both charges confirmed on the card statement. Refunding the second one.' },
      ]),
      ...on('web', 'Today', [{ from: 'customer', time: '8:40 AM', text: 'Thanks! Could the receipt go to my work email instead?' }]),
    ],
  },
  {
    id: 'emma',
    name: 'Emma Rossi',
    subject: 'Shorten the sleeves on the Atlas Jacket',
    ticketStatus: 'open',
    escalation: 'taken_over',
    assignee: 'Maya Rahman',
    needsReply: false,
    channel: 'discord',
    updated: '1h',
    messages: on('discord', 'Today', [
      { from: 'customer', time: '7:51 AM', text: 'Could the sleeves on my Atlas Jacket be shortened a little?' },
      { from: 'ai', time: '7:51 AM', text: 'That’s one for our tailoring team. I’ve passed them everything we’ve discussed, so you won’t need to repeat it.' },
      { from: 'agent', time: '7:58 AM', author: 'Maya · Tailoring', text: 'Hi Emma! Atlas Jacket in Black, size Medium, got it. How much shorter would you like the sleeves?' },
    ]),
  },
  {
    id: 'ryan',
    name: 'Ryan Cooper',
    subject: 'Return label for order #4977',
    ticketStatus: 'open',
    needsReply: false,
    category: 'Orders',
    channel: 'email',
    updated: '2h',
    messages: on('email', 'Today', [
      { from: 'customer', time: '7:05 AM', text: 'Hello, I’d like to return the Harbor Tee from order #4977. It’s unworn, tags still on.' },
      { from: 'ai', time: '7:06 AM', text: 'No problem, you’re within the 30 days. Your free return label is attached. Drop the parcel at any courier point.' },
    ]),
  },
  {
    id: 'leo',
    name: 'Leo Fischer',
    subject: 'Do you ship to Germany?',
    ticketStatus: 'open',
    needsReply: false,
    channel: 'messenger',
    updated: '6h',
    messages: on('messenger', 'Today', [
      { from: 'customer', time: '2:30 AM', text: 'Hi from Berlin, do you ship to Germany?' },
      { from: 'ai', time: '2:30 AM', text: 'We do. International orders arrive in 7–10 business days, tracked all the way.' },
      { from: 'customer', time: '2:31 AM', text: 'Great, ordering now.' },
      { from: 'ai', time: '2:31 AM', text: 'Lovely. Your tracking link will come by email as soon as it ships.' },
    ]),
  },
  {
    id: 'farhan',
    name: 'Farhan Ali',
    subject: 'Swap my shirt for a Large',
    ticketStatus: 'open',
    needsReply: false,
    category: 'Orders',
    channel: 'telegram',
    updated: '17h',
    messages: on('telegram', 'Yesterday', [
      { from: 'customer', time: '3:50 PM', text: 'Can I swap my shirt for a Large?' },
      { from: 'ai', time: '3:50 PM', text: 'Yes. I’ve set up the exchange. The courier brings the Large on Friday and collects the Medium.' },
      { from: 'customer', time: '3:51 PM', text: 'Perfect, thanks.' },
      { from: 'ai', time: '3:51 PM', text: 'You’re welcome, Farhan. Enjoy the shirt.' },
    ]),
  },
  {
    id: 'sarah',
    name: 'Sarah Miller',
    subject: 'Change delivery address for #4821',
    ticketStatus: 'closed',
    needsReply: false,
    category: 'Orders',
    channel: 'web',
    updated: '19h',
    messages: on('web', 'Yesterday', [
      ...HERO.first.messages.map(({ from, text, time }) => ({ from, text, time })),
      { from: 'customer', time: '1:04 PM', text: '14 Elm Street, please.' },
      { from: 'ai', time: '1:04 PM', text: 'Done. #4821 now goes to 14 Elm Street.' },
    ]),
  },
];

/* ------------------------------------------------------------------ *
 * Honesty guard. A demo conversation that uses a channel which is not
 * live would imply an integration that does not exist; fail the build.
 * ------------------------------------------------------------------ */
const used: ChannelId[] = [
  HERO.first.channel,
  HERO.second.channel,
  ...INBOX.map((t) => t.channel),
  ...DAY.flatMap((d) => [d.channel, ...d.messages.map((m) => m.channel)]),
  STORE_CHAT.channel,
];
for (const id of used) {
  if (!isLive(id)) throw new Error(`Demo data uses "${id}", which is not live. Use a live channel or mark it live in channels.ts.`);
}
