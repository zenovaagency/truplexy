/**
 * Overview content for the channel pages (/channels/<id>): what Truplexy does
 * on a channel, the facts about it and the questions people ask. The sample
 * conversations are in ./channel-demos.ts, and the short answer, setup steps
 * and limits in ./channel-setup.ts. No code here: that is on the /docs pages.
 * Platforms with an app marketplace (`connect` in ./channels.ts) have no docs:
 * they connect from the dashboard, and their page has the steps.
 *
 * Which channels exist, and whether they are live, comes from ./channels.ts.
 * Developer tools (REST API, webhooks, custom integrations) aren't channels
 * customers use, so they have docs but no overview page.
 */
import type { ChannelId } from './channels';
import { availability } from './setup-guides';

export type OverviewId = Exclude<ChannelId, 'api' | 'webhooks' | 'custom'>;

export interface ChannelPage {
  /** One line for cards and lists. */
  blurb: string;
  /** The lede under the page title. */
  summary: string;
  /** What Truplexy does on this channel, in plain words. */
  capabilities: string[];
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

/* Answers several channels share. Every FAQ answer restates something the product, the setup guides or the pricing
   data already say: keep it that way when editing. Plain text: the same words go into the page's FAQPage JSON-LD. */
const metaWindow: [string, string] = [
  'How long does my team have to reply?',
  'Up to 24 hours after the customer’s last message. That is Meta’s rule, and Truplexy doesn’t send template messages, so your team can write again once the customer does. A later reply is saved on the ticket but not sent.',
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
    recognisedBy: 'Their Telegram account.',
    teamRepliesFrom: fromTickets,
    setup: 'Create a bot with @BotFather and add a small handler on your server.',
    faq: [
      ['How do I make an AI support bot on Telegram?', 'Create a bot with @BotFather, point its webhook at your server, and add a small handler that asks Truplexy for each reply. The setup guide has the steps and the code.'],
      ['Do I need a server?', 'Yes, one reachable over https. It keeps the bot token and your chat key private. The guide has sample code for Node.js, Python, PHP and Go.'],
      ['Does it work in groups?', 'Yes. Add the bot to a group and it answers text messages there, as well as in private chats.'],
      ['How does my team answer a Telegram customer?', `${webhookReplies} It arrives in the same Telegram chat.`],
    ],
    planLabel: 'Telegram',
    related: ['discord', 'whatsapp', 'web'],
  },

  discord: {
    blurb: 'A ready-made bot that answers support tickets in your server.',
    summary: 'A ready-made bot for your Discord server. Members open a private ticket, your assistant answers first, and your team steps in when a person should help.',
    capabilities: [
      'Members press “Open a ticket” and get a private channel of their own.',
      'Your assistant answers first, from the articles and files you add.',
      'A teammate takes over in Discord or from the dashboard, and both stay in step.',
      'Comes with moderation commands and welcome messages.',
    ],
    recognisedBy: 'Their Discord account.',
    teamRepliesFrom: 'The ticket’s channel in Discord, or Tickets in the Truplexy dashboard.',
    setup: 'One click in the dashboard: pick your server in Discord and approve the Truplexy bot. No code.',
    faq: [
      ['How do I add the support bot to my Discord server?', 'Open Integrations in the dashboard, connect Discord, pick your server and approve the Truplexy bot. There is no code to write and nothing to host.'],
      ['Will it answer every message in my server?', 'No. It answers in tickets. A member presses “Open a ticket”, gets a private channel, and the assistant replies there. Your open channels stay as they are.'],
      ['Can a moderator or teammate take over?', 'Yes, in Discord or from Tickets in the dashboard. A reply written in the dashboard is posted in the ticket’s channel.'],
      ['Does the bot work without a paid plan?', 'Partly. Moderation commands and welcome messages work on a linked server without an active plan. Tickets and AI replies need one.'],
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
    recognisedBy: 'Their Messenger account.',
    teamRepliesFrom: fromTickets,
    setup: 'From Integrations in the dashboard, through your own Meta app, with a step-by-step guide. You will need your Page ID, a Page access token and the app secret. No code on your server.',
    faq: [
      ['What do I need to connect my Facebook Page?', 'Your own Meta app, your Page ID, a Page access token and the app secret. A step-by-step guide in the dashboard shows where to find each one.'],
      ['Do I need to write code?', 'No. You connect from Integrations in the dashboard, and nothing runs on your server.'],
      ['Why don’t messages from customers arrive yet?', 'Until Meta reviews your app, only people with a role on it reach the assistant. Publish the app and request pages_messaging in App Review, and messages from everyone else start to arrive.'],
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
    recognisedBy: 'Their Instagram account.',
    teamRepliesFrom: fromTickets,
    setup: 'From Integrations in the dashboard, through your own Meta app and the Facebook Page your professional account is linked to, with a step-by-step guide. No code on your server.',
    faq: [
      ['How do I automate replies to Instagram DMs?', 'Connect your professional account from Integrations in the dashboard, through your own Meta app and the Facebook Page it is linked to. The assistant then answers Direct messages from your knowledge base.'],
      ['Does it work with a personal Instagram account?', 'No. Instagram only offers messaging to professional accounts connected to a Facebook Page.'],
      ['Do I need to write code?', 'No. A step-by-step guide in the dashboard covers Meta’s side, and nothing runs on your server.'],
      ['Does Meta have to approve my app?', 'Yes, before customers can reach the assistant. Until App Review passes, only people with a role on your Meta app get answers.'],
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
    blurb: 'A chat on your storefront that answers shoppers and suggests your products.',
    summary: 'A chat on your Shopify storefront that answers shoppers, suggests your products, and brings in your team when a person should help.',
    capabilities: [
      'A chat on every page of your storefront, styled to match your theme.',
      'Suggests your products with picture, price and link.',
      'Keeps guests anonymous, and recognises customers who are signed in to your store.',
      'Hands over to your team with the conversation attached.',
    ],
    recognisedBy: 'Their Shopify customer account when signed in; guests stay anonymous.',
    teamRepliesFrom: 'Tickets in the Truplexy dashboard. The reply appears in the storefront chat.',
    setup: 'One click in the dashboard: approve the Truplexy app on your store, then turn on the chat in your theme. No code.',
    faq: [
      ['How do I add an AI chatbot to my Shopify store?', 'Approve the Truplexy app on your store from Integrations in the dashboard, then turn on the chat in your theme. No code is needed.'],
      ['Can it look up orders?', 'Not yet. Order lookups are coming soon on Shopify. Until then, the assistant can hand order questions to your team, with the conversation attached.'],
      ['Can it answer questions about products?', 'Yes. It searches your store when a shopper asks and suggests up to five products, each with its picture, price, stock and link. Shoppers can also send a photo of what they are looking for.'],
      ['Can the assistant change or cancel an order?', 'No. When an order needs changing, it can hand the conversation to your team.'],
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
      'Looks up an order when the number and the email on it match.',
      'Choose the title, greeting, colour, picture and position from the Truplexy dashboard.',
      'Hands over to your team with the conversation attached.',
    ],
    recognisedBy: 'An email address, when the shopper shares one.',
    teamRepliesFrom: 'Tickets in the Truplexy dashboard. Replies show up in the chat live.',
    setup: 'Install the Truplexy Chat plugin, then connect your store in the dashboard for order and product lookups.',
    faq: [
      ['How do I add an AI chatbot to WooCommerce?', 'Install the Truplexy Chat plugin and paste your chat key. Then connect the store in the dashboard, and turn on the order and product lookups under Tools.'],
      ['What access does it need to my store?', 'Read-only. Your store asks you to approve it when you connect, so there are no API keys to copy.'],
      ['Can a shopper see someone else’s order?', 'No. An order is only shown when the email matches its billing email. A wrong email and a missing order get the same answer.'],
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
