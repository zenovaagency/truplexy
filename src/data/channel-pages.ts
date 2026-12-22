/**
 * Overview content for the channel pages (/channels/<id>): what Truplexy does
 * on a channel, how a conversation runs, and a sample conversation. No setup
 * detail and no code here; that is ./setup-guides.ts and the /docs pages.
 * Platforms with an app marketplace (`connect` in ./channels.ts) have no docs:
 * they connect from the dashboard in one click, and their page says so.
 *
 * Which channels exist, and whether they are live, comes from ./channels.ts.
 * Developer tools (REST API, webhooks, custom integrations) aren't channels
 * customers use, so they have docs but no overview page.
 *
 * Sample conversations use the fictional store and cast of ./demo.ts.
 */
import type { ChannelId } from './channels';
import { availability, type FlowNodeText } from './setup-guides';

export type OverviewId = Exclude<ChannelId, 'api' | 'webhooks' | 'custom'>;

export interface DemoLine {
  /** customer / ai / agent are chat bubbles; event is a status line between them. */
  from: 'customer' | 'ai' | 'agent' | 'event';
  text: string;
  author?: string;
}

/** A sample conversation, drawn in the platform's own look by ChannelDemo. */
export interface ChannelDemoData {
  /** Where it happens, e.g. "Loom & Lane · WhatsApp". The demo's accessible label. */
  context: string;
  /** The customer's display name. */
  customer: string;
  /** The thread subject, for email and help desks. */
  subject?: string;
  /** The page the website chat sits on, as a URL path. */
  page?: string;
  lines: DemoLine[];
}

export interface ChannelPage {
  /** One line for cards and lists. */
  blurb: string;
  /** The lede under the page title. */
  summary: string;
  /** What Truplexy does on this channel, in plain words. */
  capabilities: string[];
  /** How a conversation runs, from the customer's side. */
  journey: [FlowNodeText, FlowNodeText, FlowNodeText];
  journeyLabel: string;
  demo: ChannelDemoData;
  /** How Truplexy recognises a person here. */
  recognisedBy: string;
  /** Where your team answers from. */
  teamRepliesFrom: string;
  /** What setting it up involves, in one line. */
  setup: string;
  /** Questions specific to this channel. */
  faq: [question: string, answer: string][];
  /** The label of this channel's row in the pricing comparison. */
  planLabel: string;
  related: OverviewId[];
}

const STORE = 'Loom & Lane';

/* Answers several channels share. Every FAQ answer restates something the product, the setup guides or the pricing
   data already say: keep it that way when editing. Plain text: the same words go into the page's FAQPage JSON-LD. */
const metaWindow: [string, string] = [
  'How long does my team have to reply?',
  'Up to 24 hours after the customer’s last message. That is Meta’s rule, and Truplexy doesn’t send template messages, so your team can write again once the customer does.',
];
const metaFees = (name: string): [string, string] => [
  `Does ${name} cost extra?`,
  `${name} is included on Starter and Pro, and both start with a free trial. Meta may charge its own fees, which are separate from your Truplexy plan.`,
];
const webhookReplies = `Your team replies from Tickets, and a webhook hands the reply to your server to deliver. Webhooks are on ${availability('Webhooks').text}.`;
const readOnly: [string, string] = [
  'Can the assistant change or cancel an order?',
  'No. Its built-in order tool is read-only. When an order needs changing, it can hand the conversation to your team.',
];
const fromTickets = 'Tickets in the Truplexy dashboard. The reply goes out on this channel.';

/** The usual three steps of a conversation on a channel customers write on. */
const journey = (name: string, team = 'Your team takes over from Tickets with the whole conversation in front of them. Their reply goes back on ' + name + '.'): ChannelPage['journey'] => [
  { label: 'Customer', title: `Writes on ${name}`, text: `Your customer uses ${name} as they always do. Nothing to install, no new account.` },
  { label: 'Truplexy', title: 'Answers right away', text: 'From your knowledge base and tools, day or night, and remembers the customer for next time.' },
  { label: 'Your team', title: 'Steps in when needed', text: team },
];

export const PAGES: Record<OverviewId, ChannelPage> = {
  web: {
    blurb: 'A chat widget for any website, in every popular framework.',
    summary: 'A chat on your website that answers visitors right away, keeps their conversation when they come back, and brings in your team when a person should help.',
    capabilities: [
      'A chat button or an inline chat that matches your brand’s colours and wording.',
      'Visitors keep their conversation when they reload the page or come back another day.',
      'Your team’s replies appear in the chat live, so a handoff feels like one conversation.',
      'Ask for a name and email when you want them, or recognise your own signed-in customers.',
    ],
    journey: journey('your website', 'Your team takes over from Tickets with the whole conversation in front of them. Their reply appears in the chat live.'),
    journeyLabel: 'A visitor asks a question in the chat on your website, Truplexy answers right away, and your team steps in from Tickets when a person should help.',
    demo: {
      context: `${STORE} · Website chat`,
      customer: 'Daniel Park',
      page: '/account/billing',
      lines: [
        { from: 'customer', text: 'I was charged twice for September.' },
        { from: 'ai', text: 'Sorry about that — I can see both charges. I’m bringing in billing to review the refund.' },
        { from: 'event', text: 'Handed to Priya · Billing, with the full history' },
        { from: 'agent', author: 'Priya · Billing', text: 'Hi Daniel — I can see the duplicate charge. I’ve started your refund; it’ll be back on your card in 3–5 business days.' },
      ],
    },
    recognisedBy: 'A signed session per visitor, plus an email address when they share one or you sign them in.',
    teamRepliesFrom: 'Tickets in the Truplexy dashboard. Replies show up in the chat live.',
    setup: 'Add the widget to your pages and one small route on your server.',
    faq: [
      ['How do I add an AI chat widget to my website?', 'Add the widget to your pages and one small route to your server. The route holds your chat key, so no secret ever reaches the browser. On WordPress, one plugin does both.'],
      ['Does it work with my website builder or framework?', 'Yes. There are recipes for React, Next.js, Vue, Nuxt, Svelte, Angular, Astro, plain HTML and more, and a plugin for WordPress.'],
      ['Can it look like the rest of my site?', 'Yes. Colours, fonts, position, heading and greeting are all yours to set, with a light theme, a dark one, or one that follows the visitor’s device.'],
      ['Do visitors need an account to chat?', 'No. Each visitor gets a signed session, so the conversation is still there when they reload or come back. You can ask for a name and email first, or recognise your own signed-in customers.'],
      ['What happens when a visitor wants a person?', 'The conversation becomes a ticket with everything said so far. Your team replies from Tickets, and the reply appears in the same chat, live.'],
    ],
    planLabel: 'Website chat',
    related: ['wordpress', 'shopify', 'telegram'],
  },

  telegram: {
    blurb: 'A Telegram bot that answers in private chats and groups.',
    summary: 'A Telegram bot that answers your customers in private chats and groups, with the same memory and handoff as every other channel.',
    capabilities: [
      'Answers customers in private chats and in groups.',
      'Recognises each person, so a customer who wrote last week doesn’t start over.',
      'Hands the conversation to your team when a person should help, and delivers their reply in the same chat.',
      'Every conversation that needs follow-up becomes a ticket, with the customer attached.',
    ],
    journey: journey('Telegram'),
    journeyLabel: 'A customer messages your Telegram bot, Truplexy answers right away, and your team steps in from Tickets when needed.',
    demo: {
      context: `${STORE} bot · Telegram`,
      customer: 'Ryan Cooper',
      lines: [
        { from: 'customer', text: 'Can I swap my shirt for a Large?' },
        { from: 'ai', text: 'Yes. I’ve set up the exchange — the courier brings the Large on Friday and collects the Medium.' },
        { from: 'customer', text: 'Perfect, thanks.' },
      ],
    },
    recognisedBy: 'Their Telegram account.',
    teamRepliesFrom: fromTickets,
    setup: 'Create a bot with @BotFather and add a small handler on your server.',
    faq: [
      ['How do I make an AI support bot on Telegram?', 'Create a bot with @BotFather, point its webhook at your server, and add a small handler that asks Truplexy for each reply. The setup guide has the steps and the code.'],
      ['Do I need a server?', 'Yes, one reachable over https. It keeps the bot token and your chat key private. The guide has sample code for Node.js, Python, PHP, Go, Java, C# and Ruby.'],
      ['Does it work in groups?', 'Yes. Add the bot to a group and it answers text messages there, as well as in private chats.'],
      ['How does my team answer a Telegram customer?', `${webhookReplies} It arrives in the same Telegram chat.`],
    ],
    planLabel: 'Telegram',
    related: ['discord', 'whatsapp', 'web'],
  },

  discord: {
    blurb: 'A support bot for your community server, in channels or DMs.',
    summary: 'A support bot for your Discord community that answers in server channels or direct messages, so members get help without waiting for a moderator.',
    capabilities: [
      'Answers in the server channels you choose and in direct messages.',
      'Recognises each member, with their history from other channels too.',
      'Shows that it’s typing while it works on an answer.',
      'Hands over to your team, whose reply the bot posts back in Discord.',
    ],
    journey: journey('Discord'),
    journeyLabel: 'A member writes to your Discord bot, Truplexy answers right away, and your team steps in from Tickets when needed.',
    demo: {
      context: `#help · ${STORE} community`,
      customer: 'Emma Rossi',
      lines: [
        { from: 'customer', text: 'What was the black one you showed me earlier?' },
        { from: 'event', text: 'Remembered from the website chat this morning' },
        { from: 'ai', text: 'The one we looked at earlier was the Atlas Jacket in Black. Want me to send you the product link again?' },
      ],
    },
    recognisedBy: 'Their Discord account.',
    teamRepliesFrom: fromTickets,
    setup: 'One click in the dashboard: pick your server in Discord and approve the Truplexy bot. No code.',
    faq: [
      ['How do I add the support bot to my Discord server?', 'Open Integrations in the dashboard, connect Discord, pick your server and approve the Truplexy bot. There is no code to write and nothing to host.'],
      ['Will it answer every message in my server?', 'It answers in the channels it can read and in direct messages. Choose its channels with Discord’s own permissions.'],
      ['Can a moderator or teammate take over?', 'Yes. Your team replies from Tickets with the whole conversation in front of them, and the bot posts the reply back in Discord.'],
      ['Where do the answers come from?', 'From the articles and files you add to your knowledge base. When the assistant can’t find a reliable answer it says so, asks a question or offers a person.'],
    ],
    planLabel: 'Discord',
    related: ['telegram', 'slack', 'web'],
  },

  whatsapp: {
    blurb: 'Answer customers on your WhatsApp Business number.',
    summary: 'Answer customers on your WhatsApp Business number, at any hour, with their history shared across every other channel they use.',
    capabilities: [
      'Answers messages to your WhatsApp business number within seconds, day or night.',
      'Recognises customers by phone number, so someone who also emails you is one customer with one history.',
      'Passes questions it shouldn’t answer, like bulk pricing, to your team with everything said so far.',
      'Your team’s reply arrives in the same WhatsApp chat.',
    ],
    journey: journey('WhatsApp'),
    journeyLabel: 'A customer messages your WhatsApp number, Truplexy answers right away, and your team steps in from Tickets when needed.',
    demo: {
      context: `${STORE} · WhatsApp`,
      customer: 'Lucas Martin',
      lines: [
        { from: 'customer', text: 'Do you deliver to Chicago? And is there a discount on 20 jackets?' },
        { from: 'ai', text: 'Yes — Chicago takes 2–3 days. Bulk pricing is our team’s call, so I’ve passed it on for 9 AM.' },
        { from: 'event', text: 'Next morning · picked up by Alex · Sales' },
        { from: 'agent', author: 'Alex · Sales', text: 'Morning Lucas! For 20 jackets we can do 15% off, delivered to Chicago by Thursday. Shall I send the invoice?' },
      ],
    },
    recognisedBy: 'Their phone number.',
    teamRepliesFrom: fromTickets,
    setup: 'From Integrations in the dashboard, through your own Meta app, with a step-by-step guide. Plan a good part of a day the first time, especially for WhatsApp Business verification. No code on your server.',
    faq: [
      ['How do I connect an AI chatbot to WhatsApp Business?', 'From Integrations in the dashboard, through your own Meta app. A step-by-step guide asks for four details from Meta: the phone number ID, the WhatsApp Business Account ID, a system-user access token and the app secret.'],
      ['How long does setup take?', 'Plan a good part of a day the first time. Meta’s WhatsApp Business verification is usually the slow part.'],
      ['Do I need the WhatsApp Business app?', 'No. When you connect, Meta walks you through adding a business phone number to the WhatsApp Business Platform, or picking one you already have.'],
      metaWindow,
      metaFees('WhatsApp'),
    ],
    planLabel: 'WhatsApp',
    related: ['messenger', 'instagram', 'email'],
  },

  messenger: {
    blurb: 'Reply to messages sent to your Facebook Page.',
    summary: 'Reply to messages sent to your Facebook Page right away, with the conversation shared across your other channels.',
    capabilities: [
      'Answers messages to your Facebook Page as they arrive.',
      'Recognises each person, so their history follows them.',
      'Hands over to your team, whose reply arrives in Messenger.',
      'Every conversation that needs follow-up becomes a ticket.',
    ],
    journey: journey('Messenger'),
    journeyLabel: 'A customer messages your Facebook Page, Truplexy answers right away, and your team steps in from Tickets when needed.',
    demo: {
      context: `${STORE} · Messenger`,
      customer: 'Lena Fischer',
      lines: [
        { from: 'customer', text: 'Hi from Berlin — do you ship to Germany?' },
        { from: 'ai', text: 'We do. International orders arrive in 7–10 business days, tracked all the way.' },
        { from: 'customer', text: 'Great, ordering now.' },
      ],
    },
    recognisedBy: 'Their Messenger account.',
    teamRepliesFrom: fromTickets,
    setup: 'From Integrations in the dashboard, through your own Meta app, with a step-by-step guide. You will need your Page ID, a Page access token and the app secret. No code on your server.',
    faq: [
      ['What do I need to connect my Facebook Page?', 'Your own Meta app, your Page ID, a Page access token and the app secret. A step-by-step guide in the dashboard shows where to find each one.'],
      ['Do I need to write code?', 'No. You connect from Integrations in the dashboard, and nothing runs on your server.'],
      ['Can a person take over the conversation?', 'Yes. It reaches your team in Tickets with everything said so far. The assistant stays quiet while a teammate has it, and their reply arrives in Messenger.'],
      metaWindow,
      metaFees('Messenger'),
    ],
    planLabel: 'Facebook Messenger',
    related: ['instagram', 'whatsapp', 'web'],
  },

  instagram: {
    blurb: 'Answer Instagram Direct messages to your business account.',
    summary: 'Answer Instagram Direct messages to your business account, so questions from your posts and stories never wait.',
    capabilities: [
      'Answers Direct messages to your Instagram professional account.',
      'Recognises each person, with their history from your other channels.',
      'Hands over to your team, whose reply arrives in Direct.',
      'Every conversation that needs follow-up becomes a ticket.',
    ],
    journey: journey('Instagram'),
    journeyLabel: 'A customer sends your Instagram account a Direct message, Truplexy answers right away, and your team steps in from Tickets when needed.',
    demo: {
      context: `@loomandlane · Instagram Direct`,
      customer: 'Mia Johnson',
      lines: [
        { from: 'customer', text: 'Is the Atlas Jacket back in Medium?' },
        { from: 'ai', text: 'It is — Medium came back in this morning, in Black and Olive. Want me to hold one for you?' },
        { from: 'customer', text: 'Black, please!' },
        { from: 'ai', text: 'Done. A Black Medium is on hold for you until tomorrow evening.' },
      ],
    },
    recognisedBy: 'Their Instagram account.',
    teamRepliesFrom: fromTickets,
    setup: 'From Integrations in the dashboard, through your own Meta app and the Facebook Page your professional account is linked to, with a step-by-step guide. No code on your server.',
    faq: [
      ['How do I automate replies to Instagram DMs?', 'Connect your professional account from Integrations in the dashboard, through your own Meta app and the Facebook Page it is linked to. The assistant then answers Direct messages from your knowledge base.'],
      ['Does it work with a personal Instagram account?', 'No. Instagram only offers messaging to professional accounts connected to a Facebook Page.'],
      ['Do I need to write code?', 'No. A step-by-step guide in the dashboard covers Meta’s side, and nothing runs on your server.'],
      metaWindow,
      metaFees('Instagram'),
    ],
    planLabel: 'Instagram',
    related: ['messenger', 'whatsapp', 'web'],
  },

  email: {
    blurb: 'Answer support emails, one conversation per thread.',
    summary: 'Answer support emails as they arrive, one conversation per thread, with the sender matched to everything else they’ve told you.',
    capabilities: [
      'Answers emails to your support address within minutes.',
      'Keeps each email thread as one conversation, however long it gets.',
      'Recognises the sender by email address, so a customer who also chats on your site is one customer.',
      'Hands over to your team, whose reply goes out by email.',
    ],
    journey: journey('email', 'Your team takes over from Tickets with the whole thread in front of them. Their reply goes out by email.'),
    journeyLabel: 'A customer emails your support address, Truplexy answers right away, and your team steps in from Tickets when needed.',
    demo: {
      context: `support@loomandlane.example · Email`,
      customer: 'Sarah Miller',
      subject: 'Order #4821',
      lines: [
        { from: 'customer', text: 'Hi, can I still change the delivery address on my order?' },
        { from: 'ai', text: 'Hi Sarah — yes, #4821 hasn’t been dispatched yet. Reply with the new address and I’ll update it.' },
        { from: 'customer', text: '14 Elm Street, please.' },
        { from: 'ai', text: 'Done — #4821 will now be delivered to 14 Elm Street.' },
      ],
    },
    recognisedBy: 'Their email address.',
    teamRepliesFrom: 'Tickets in the Truplexy dashboard. The reply goes out by email.',
    setup: 'Route your support address to an inbound mail service and add a small handler on your server.',
    faq: [
      ['Which email providers work?', 'Any inbound mail service that posts emails to a webhook, such as Postmark, SendGrid or Mailgun.'],
      ['Can I keep my support address?', 'Yes. Customers write to the address they already use; you route it to the inbound mail service, which passes each email to your server.'],
      ['Does it keep a long email thread together?', 'Yes. Each thread is one conversation, and the sender is matched by email address to their history on your other channels.'],
      ['How does my team answer an email?', `${webhookReplies} Your server sends it by email.`],
    ],
    planLabel: 'Email',
    related: ['web', 'hubspot', 'zendesk'],
  },

  shopify: {
    blurb: 'A chat on your storefront that can look up orders and products.',
    summary: 'A chat on your Shopify storefront that answers shoppers, looks up their orders and your products, and brings in your team when a person should help.',
    capabilities: [
      'A chat on every page of your storefront, styled to match your theme.',
      'Looks up order status for signed-in customers, and searches your products.',
      'Keeps guests anonymous, and recognises customers who are signed in to your store.',
      'Hands over to your team with the order and the conversation attached.',
    ],
    journey: journey('your Shopify store', 'Your team takes over from Tickets with the order and conversation in front of them. Their reply appears in the chat.'),
    journeyLabel: 'A shopper asks a question in the chat on your Shopify store, Truplexy answers and looks up their order, and your team steps in from Tickets when needed.',
    demo: {
      context: `${STORE} storefront · Shopify`,
      customer: 'James Wong',
      page: '/products/atlas-jacket',
      lines: [
        { from: 'customer', text: 'Where is my order?' },
        { from: 'event', text: 'Looked up order #4821' },
        { from: 'ai', text: 'Order #4821 left the warehouse this morning and should reach you on Thursday. Want the tracking link?' },
        { from: 'customer', text: 'Yes please.' },
      ],
    },
    recognisedBy: 'Their Shopify customer account when signed in; guests stay anonymous.',
    teamRepliesFrom: 'Tickets in the Truplexy dashboard. The reply appears in the storefront chat.',
    setup: 'One click in the dashboard: approve the Truplexy app on your store, then turn on the chat in your theme. No code.',
    faq: [
      ['How do I add an AI chatbot to my Shopify store?', 'Approve the Truplexy app on your store from Integrations in the dashboard, then turn on the chat in your theme. No code is needed.'],
      ['Can it look up orders?', 'Yes, for signed-in customers, once you turn on order status under Tools. Guests stay anonymous, so they can’t see an order.'],
      ['Can it answer questions about products?', 'Yes. Turn on product search under Tools and it can look up names, prices and stock.'],
      readOnly,
      ['Which plan do I need for Shopify?', 'Any of them. Shopify is included on every plan.'],
    ],
    planLabel: 'Shopify',
    related: ['woocommerce', 'web', 'instagram'],
  },

  woocommerce: {
    blurb: 'Support chat for a WooCommerce store, with order lookups.',
    summary: 'Support chat for your WooCommerce store that answers shoppers and looks up their orders, added with one WordPress plugin.',
    capabilities: [
      'A chat button on every page of your store, from one plugin.',
      'Looks up orders for your customers.',
      'Choose the title, greeting, colour, picture and position from the Truplexy dashboard.',
      'Hands over to your team with the conversation attached.',
    ],
    journey: journey('your store', 'Your team takes over from Tickets with the whole conversation in front of them. Their reply appears in the chat.'),
    journeyLabel: 'A shopper asks a question in the chat on your WooCommerce store, Truplexy answers and looks up their order, and your team steps in from Tickets when needed.',
    demo: {
      context: `${STORE} store · WooCommerce`,
      customer: 'Olivia Brown',
      page: '/shop/linen-shirt',
      lines: [
        { from: 'customer', text: 'Has my order shipped yet? It’s #4821.' },
        { from: 'event', text: 'Looked up order #4821' },
        { from: 'ai', text: 'Not yet — #4821 is packed and leaves the warehouse today. You’ll get the tracking link by email.' },
      ],
    },
    recognisedBy: 'An email address, when the shopper shares one.',
    teamRepliesFrom: 'Tickets in the Truplexy dashboard. Replies show up in the chat live.',
    setup: 'Install the Truplexy Chat plugin, then connect your store in the dashboard for order and product lookups.',
    faq: [
      ['How do I add an AI chatbot to WooCommerce?', 'Install the Truplexy Chat plugin and paste your chat key. Then connect the store in the dashboard, and turn on the order and product lookups under Tools.'],
      ['What access does it need to my store?', 'Read-only. Your store asks you to approve it when you connect, so there are no API keys to copy.'],
      readOnly,
      ['Is it the same plugin as for WordPress?', 'Yes. The Truplexy Chat plugin works on any WordPress site; for a store you also connect order lookups.'],
    ],
    planLabel: 'WooCommerce',
    related: ['wordpress', 'shopify', 'web'],
  },

  wordpress: {
    blurb: 'Add the assistant to any WordPress site with a small plugin.',
    summary: 'Add the Truplexy chat to any WordPress site with one plugin: no theme edits, no code, and your chat key stays on your server.',
    capabilities: [
      'One plugin adds the chat button to every page.',
      'Choose the title, greeting, colour, picture and position from the Truplexy dashboard.',
      'Visitors keep their conversation when they come back.',
      'Your team’s replies appear in the chat live.',
    ],
    journey: journey('your WordPress site', 'Your team takes over from Tickets with the whole conversation in front of them. Their reply appears in the chat live.'),
    journeyLabel: 'A visitor asks a question in the chat on your WordPress site, Truplexy answers right away, and your team steps in from Tickets when needed.',
    demo: {
      context: `${STORE} blog · WordPress`,
      customer: 'Mateo García',
      page: '/journal/caring-for-linen',
      lines: [
        { from: 'customer', text: 'How do I wash the linen shirts?' },
        { from: 'ai', text: 'Cold, gentle cycle, and hang to dry. Linen softens with every wash, so skip the fabric softener.' },
      ],
    },
    recognisedBy: 'A session per visitor, plus an email address when they share one.',
    teamRepliesFrom: 'Tickets in the Truplexy dashboard. Replies show up in the chat live.',
    setup: 'Install the Truplexy Chat plugin and paste your chat key on its settings page.',
    faq: [
      ['How do I add an AI chatbot to WordPress?', 'Upload the Truplexy Chat plugin under Plugins, activate it, and paste your chat key on the settings page that opens. It says Connected when the key works.'],
      ['Do I need to edit my theme?', 'No. The plugin adds the chat to every page by itself.'],
      ['Is my chat key safe?', 'Yes. It stays on your WordPress server and never appears in a page. To keep it out of the database too, define it in wp-config.php instead.'],
      ['Where do I change how the chat looks?', 'In the Truplexy dashboard, under Integrations → Chat widget: title, greeting, colour, picture and position.'],
      ['Does it work with WooCommerce?', 'Yes, the same plugin runs on a store. Connect the store in the dashboard to add order and product lookups.'],
    ],
    planLabel: 'Website chat',
    related: ['woocommerce', 'web', 'shopify'],
  },

  hubspot: {
    blurb: 'Answer HubSpot conversations inbox threads automatically.',
    summary: 'Answer threads in your HubSpot conversations inbox automatically, with each customer matched to the rest of their history.',
    capabilities: [
      'Answers new messages in your HubSpot conversations inbox.',
      'Matches the sender to their history on your other channels.',
      'Leaves the thread to your team when a person should help.',
      'Every conversation that needs follow-up becomes a ticket.',
    ],
    journey: journey('HubSpot', 'Your team takes over from Tickets with the whole conversation in front of them. Their reply reaches the HubSpot thread.'),
    journeyLabel: 'A new message arrives in your HubSpot inbox, Truplexy answers right away, and your team steps in from Tickets when needed.',
    demo: {
      context: `HubSpot inbox · ${STORE}`,
      customer: 'James Wong',
      subject: 'Moving my renewal date',
      lines: [
        { from: 'customer', text: 'Can I move my renewal date to the 15th?' },
        { from: 'ai', text: 'Yes. Your renewal moves to the 15th from next month, and nothing changes on this cycle. Want a reminder a few days before?' },
      ],
    },
    recognisedBy: 'Their HubSpot contact, or their email address.',
    teamRepliesFrom: 'Tickets in the Truplexy dashboard. The reply reaches the HubSpot thread.',
    setup: 'One click in the dashboard: sign in to HubSpot and approve the Truplexy app. No code.',
    faq: [
      ['Can I connect HubSpot now?', 'Not yet. The HubSpot integration is coming soon. Until then, website chat, email and WhatsApp work today.'],
    ],
    planLabel: 'HubSpot',
    related: ['zendesk', 'email', 'slack'],
  },

  zendesk: {
    blurb: 'Send first replies on new Zendesk tickets.',
    summary: 'Send a first reply on every new Zendesk ticket within seconds, from an agent account you choose, so customers aren’t left waiting in the queue.',
    capabilities: [
      'Answers each new ticket with a public reply within seconds.',
      'Replies as an agent account you choose.',
      'Recognises the requester and their history on your other channels.',
      'Leaves the ticket to your team when a person should help.',
    ],
    journey: [
      { label: 'Customer', title: 'Opens a ticket', text: 'By email, form or widget, as they do today in Zendesk.' },
      { label: 'Truplexy', title: 'Replies first', text: 'Posts a public reply from your knowledge base within seconds.' },
      { label: 'Your team', title: 'Takes it from there', text: 'Picks up anything the assistant couldn’t solve from Tickets; the reply is posted on the Zendesk ticket.' },
    ],
    journeyLabel: 'A customer opens a Zendesk ticket, Truplexy posts the first reply within seconds, and your team takes it from there when needed.',
    demo: {
      context: `Ticket #3107 · Zendesk`,
      customer: 'Sarah Miller',
      subject: 'Discount code not working',
      lines: [
        { from: 'customer', text: 'My discount code SPRING10 isn’t working at checkout.' },
        { from: 'ai', author: 'Loom & Lane Support', text: 'Thanks for writing in! SPRING10 ended on Sunday, but WELCOME5 still gives you 5% off. If you’d like, our team can look at matching the spring discount.' },
        { from: 'customer', text: 'Yes please, I started the order last week.' },
        { from: 'event', text: 'Assigned to Priya · Billing' },
      ],
    },
    recognisedBy: 'Their Zendesk requester.',
    teamRepliesFrom: 'Tickets in the Truplexy dashboard. The reply is posted on the Zendesk ticket.',
    setup: 'One click in the dashboard: sign in to Zendesk as the agent the assistant replies as, and approve. No code.',
    faq: [
      ['Can I connect Zendesk now?', 'Not yet. The Zendesk integration is coming soon. Until then, website chat, email and WhatsApp work today.'],
      ['Will customers know it’s an assistant?', 'The plan is for replies to be posted by the agent account you connect with, so you can name and sign it the way you want.'],
    ],
    planLabel: 'Zendesk',
    related: ['hubspot', 'email', 'slack'],
  },

  slack: {
    blurb: 'Get escalations in Slack and reply to customers from a thread.',
    summary: 'Get escalated conversations in a Slack channel and answer customers from the thread. Slack is where your team works; customers stay on their own channel.',
    capabilities: [
      'Posts each escalation to your support channel, so the right teammate can pick it up.',
      'A teammate replies in the thread, and the customer gets it on the channel they wrote from.',
      'Every reply is recorded on the ticket, so nothing is lost outside Slack.',
    ],
    journey: [
      { label: 'Customer', title: 'Needs a person', text: 'On WhatsApp, your website or any channel, the assistant hands the conversation over.' },
      { label: 'Slack', title: 'Your team sees it', text: 'The escalation appears in your support channel.' },
      { label: 'Customer', title: 'Gets the reply', text: 'A teammate answers in the thread; the customer receives it where they wrote.' },
    ],
    journeyLabel: 'When a conversation needs a person it is posted to your Slack support channel, and a teammate’s thread reply goes back to the customer on their own channel.',
    demo: {
      context: '#support · Slack',
      customer: 'Lucas Martin',
      lines: [
        { from: 'ai', author: 'Truplexy', text: 'Escalated from WhatsApp · Lucas Martin\nBulk discount on 20 jackets, delivered to Chicago' },
        { from: 'agent', author: 'Alex · Sales', text: 'For 20 jackets we can do 15% off, delivered by Thursday. Shall I send the invoice?' },
        { from: 'event', text: 'Delivered to Lucas on WhatsApp' },
      ],
    },
    recognisedBy: 'Customers aren’t on Slack. Your teammates are, and their replies are recorded under their names.',
    teamRepliesFrom: 'A Slack thread. Replies are recorded on the ticket too.',
    setup: 'One click in the dashboard: add the Truplexy app to your workspace and pick the support channel. No code.',
    faq: [
      ['Can I connect Slack now?', 'Not yet. The Slack integration is coming soon. Until then, your team answers escalations from Tickets in the dashboard.'],
      ['Will customers need Slack?', 'No. Customers stay on their own channel; Slack is planned as a place for your team to see escalations and answer them.'],
    ],
    planLabel: 'Slack',
    related: ['teams', 'zendesk', 'whatsapp'],
  },

  teams: {
    blurb: 'Route escalations to a Teams channel and answer from there.',
    summary: 'Route escalated conversations to a Microsoft Teams channel and answer customers from the thread, while customers stay on the channel they wrote from.',
    capabilities: [
      'Posts each escalation as a card in your support channel.',
      'A teammate replies in the card’s thread, and the customer gets it on the channel they wrote from.',
      'Every reply is recorded on the ticket, so nothing is lost outside Teams.',
    ],
    journey: [
      { label: 'Customer', title: 'Needs a person', text: 'On your website, Telegram or any channel, the assistant hands the conversation over.' },
      { label: 'Teams', title: 'Your team sees it', text: 'A card for the escalation appears in your support channel.' },
      { label: 'Customer', title: 'Gets the reply', text: 'A teammate answers in the thread; the customer receives it where they wrote.' },
    ],
    journeyLabel: 'When a conversation needs a person it is posted as a card to your Teams channel, and a teammate’s thread reply goes back to the customer on their own channel.',
    demo: {
      context: 'Support › Escalations · Microsoft Teams',
      customer: 'Daniel Park',
      lines: [
        { from: 'ai', author: 'Truplexy', text: 'Escalated from Website chat · Daniel Park\nCharged twice for September' },
        { from: 'agent', author: 'Priya · Billing', text: 'Hi Daniel — I can see the duplicate charge. I’ve started your refund.' },
        { from: 'event', text: 'Delivered to Daniel in the website chat' },
      ],
    },
    recognisedBy: 'Customers aren’t on Teams. Your teammates are, and their replies are recorded under their names.',
    teamRepliesFrom: 'A Teams thread. Replies are recorded on the ticket too.',
    setup: 'One click in the dashboard: sign in with Microsoft and add the Truplexy app to your support team. No code.',
    faq: [
      ['Can I connect Microsoft Teams now?', 'Not yet. The Microsoft Teams integration is coming soon. Until then, your team answers escalations from Tickets in the dashboard.'],
      ['Will customers need Teams?', 'No. Customers stay on their own channel; Teams is planned as a place for your team to see escalations and answer them.'],
    ],
    planLabel: 'Microsoft Teams',
    related: ['slack', 'zendesk', 'web'],
  },
};

export const OVERVIEW_IDS = Object.keys(PAGES) as OverviewId[];

/**
 * Title and description of a channel that is not live yet. They say so, and
 * describe the plan in the future tense. Used instead of SEO_TITLES and the
 * page summary while the channel's status in channels.ts is 'soon'.
 */
export const SOON_SEO: Partial<Record<OverviewId, { title: string; description: string }>> = {
  hubspot: {
    title: 'HubSpot Integration for Truplexy (Coming Soon)',
    description: 'Coming soon: Truplexy is planned to answer threads in your HubSpot conversations inbox, matching each customer to their history.',
  },
  zendesk: {
    title: 'Zendesk Integration for Truplexy (Coming Soon)',
    description: 'Coming soon: Truplexy is planned to send a first reply on new Zendesk tickets, so customers aren’t left waiting in the queue.',
  },
  slack: {
    title: 'Slack Escalations for Truplexy (Coming Soon)',
    description: 'Coming soon: get escalated Truplexy conversations in a Slack channel and answer customers from the thread.',
  },
  teams: {
    title: 'Microsoft Teams Escalations for Truplexy (Coming Soon)',
    description: 'Coming soon: route escalated Truplexy conversations to a Microsoft Teams channel and answer customers from the thread.',
  },
};

/**
 * The <title> of each channel page: the phrase someone would search for, then
 * the brand. Kept to 60 characters or fewer so results don't cut it off
 * (verify:seo checks). HEADINGS below is the matching on-page heading.
 */
export const SEO_TITLES: Record<OverviewId, string> = {
  web: 'Website Chat Widget with AI Support | Truplexy',
  telegram: 'Telegram AI Support Bot for Customers | Truplexy',
  discord: 'AI Support Bot for Discord Communities | Truplexy',
  whatsapp: 'AI Chatbot for WhatsApp Business Support | Truplexy',
  messenger: 'Facebook Messenger AI Customer Support | Truplexy',
  instagram: 'Instagram DM AI Customer Support | Truplexy',
  email: 'AI Email Support Automation | Truplexy',
  shopify: 'Shopify AI Support Chatbot | Truplexy',
  woocommerce: 'WooCommerce AI Support Chatbot | Truplexy',
  wordpress: 'WordPress AI Chat Plugin for Support | Truplexy',
  hubspot: 'HubSpot AI Support Assistant | Truplexy',
  zendesk: 'Zendesk AI First-Reply Automation | Truplexy',
  slack: 'Slack Handoff for AI Customer Support | Truplexy',
  teams: 'Microsoft Teams Handoff for AI Support | Truplexy',
};

/** The H1 of each channel page: the same search phrase as the title, in plain words. A channel that is not live says so. */
export const HEADINGS: Record<OverviewId, string> = {
  web: 'AI chat widget for your website',
  telegram: 'AI support bot for Telegram',
  discord: 'AI support bot for Discord',
  whatsapp: 'AI chatbot for WhatsApp Business',
  messenger: 'AI support for Facebook Messenger',
  instagram: 'AI support for Instagram DMs',
  email: 'AI support for your email inbox',
  shopify: 'AI support chatbot for Shopify',
  woocommerce: 'AI support chatbot for WooCommerce',
  wordpress: 'AI chat plugin for WordPress',
  hubspot: 'HubSpot integration',
  zendesk: 'Zendesk integration',
  slack: 'Slack integration',
  teams: 'Microsoft Teams integration',
};

/** The channel's own colour, as light behind its demo. Decoration only: it never carries text. */
export const TINTS: Record<OverviewId, string> = {
  web: '#6f9bff',
  telegram: '#2aabee',
  discord: '#5865f2',
  whatsapp: '#25d366',
  messenger: '#8a3cff',
  instagram: '#e8408a',
  email: '#3b8df5',
  shopify: '#95bf47',
  woocommerce: '#7f54b3',
  wordpress: '#21759b',
  hubspot: '#ff7a59',
  zendesk: '#17494d',
  slack: '#e01e5a',
  teams: '#5b5fc7',
};

/** How a channel connects, in a few words, and whether code runs on the customer's own server. */
export function connection(id: OverviewId): { how: string; code: string } {
  if (id === 'discord' || id === 'shopify') return { how: 'One click', code: 'None' };
  if (id === 'whatsapp' || id === 'messenger' || id === 'instagram') return { how: 'Your own Meta app, guided', code: 'None' };
  if (id === 'wordpress' || id === 'woocommerce') return { how: 'WordPress plugin', code: 'None' };
  if (id === 'web') return { how: 'Widget and one route', code: 'One small route' };
  if (id === 'telegram' || id === 'email') return { how: 'Setup guide with code', code: 'A small handler' };
  return { how: 'Coming soon', code: 'None planned' };
}

/** The blog guide that goes with a channel, by slug. */
export const CHANNEL_POST: Partial<Record<OverviewId, string>> = {
  whatsapp: 'connect-whatsapp-business-to-an-ai-assistant',
  shopify: 'add-ai-support-chat-to-your-shopify-store',
};
