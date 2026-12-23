/**
 * For each channel that works today: the short answer to "how does it work
 * here", the setup in order, and what to know before starting. Shown on
 * /channels/<id>, listed on /docs and included in /llms-full.txt.
 *
 * The steps condense the dashboard's own guides
 * (dashboard/src/features/integrations: metaGuides.tsx, discord.tsx,
 * ShopifyChatSetup.tsx, catalog.tsx) and ./setup-guides.ts. Change those
 * first, then these. `backticks` become code.
 */
import type { OverviewId } from './channel-pages';

export type LiveChannelId = Exclude<OverviewId, 'hubspot' | 'zendesk' | 'slack' | 'teams'>;

export interface ChannelSetup {
  /** The question the page answers first, and its answer: complete on its own, in 40 to 60 words. */
  question: string;
  answer: string;
  /** How long it takes, in a few words. Only where the product says so. */
  effort: string;
  steps: [title: string, text: string][];
  /** Limits and platform rules, stated plainly. */
  limits: string[];
}

const META_ACCOUNT = 'Register as a Meta developer with the Facebook account that manages your business.';
const META_WINDOW = 'Your team can reply within 24 hours of the customer’s last message. That is Meta’s rule. A later reply is saved on the ticket but not sent.';
const META_TOKEN = 'In Business settings, add a system user with the Admin role, give it your app and your Page, then generate a token. Set its expiration to Never: Meta picks 60 days unless you change it.';
const META_REVIEW = 'Until Meta reviews your app, only people with a role on it reach the assistant. Messages from customers start to arrive once the review passes.';
const WEBHOOK_PLAN = 'Your team’s replies from Tickets reach the customer through a webhook, which is on Pro and Enterprise.';

export const SETUP: Record<LiveChannelId, ChannelSetup> = {
  web: {
    question: 'How does an AI chat widget work on a website?',
    answer:
      'Truplexy adds a chat button to your pages. When a visitor asks something, the message goes to one small route on your server, which asks Truplexy for the answer. The assistant replies from your knowledge base within seconds. When a person should help, your team answers from Tickets and the reply appears in the same chat.',
    effort: 'A snippet and one route',
    steps: [
      ['Issue a chat key', 'In the dashboard, open Integrations → Add a channel → Website chat, add your site and copy the key.'],
      ['Add the route to your server', 'Install `@truplexy/server` and add its handler. It holds the key and signs each visitor’s session. No database is needed.'],
      ['Add the widget to your pages', 'Use one script tag, or import `@truplexy/web` in your app. There are React and Vue wrappers.'],
      ['Match your brand', 'Set the title, greeting, colour, picture and position under Integrations → Chat widget.'],
      ['Test the handoff', 'Ask for a person in the chat, then reply from Tickets.'],
    ],
    limits: [
      'The chat key belongs on your server. Never put it in front-end code.',
      'Photos need widget 0.4.20 or later: one per message, no other files.',
      'The widget sets no cookies. It keeps the session in the browser’s local storage.',
      'On WordPress you don’t need the snippet or the route: the plugin adds both.',
    ],
  },
  telegram: {
    question: 'How does an AI support bot work on Telegram?',
    answer:
      'You create a bot with @BotFather and point it at a small handler on your server. Customers message the bot in a private chat or a group. The handler asks Truplexy, which answers from your knowledge base, and posts the reply. When a person should help, the conversation becomes a ticket for your team.',
    effort: 'A developer and a server',
    steps: [
      ['Issue a chat key', 'In the dashboard, open Integrations → Add a channel → Telegram, and keep the key on your server.'],
      ['Create the bot', 'Message @BotFather in Telegram, run `/newbot`, and keep the token as a server secret.'],
      ['Add the handler', 'Copy the sample for Node.js, Python, PHP or Go from the setup guide.'],
      ['Point Telegram at your server', 'Call Telegram’s `setWebhook` with the https address of your handler.'],
      ['Send your team’s replies back', 'Set up the webhook, so what your team writes in Tickets reaches the chat.'],
    ],
    limits: [
      'It needs a server reachable over https. This is not a one-click channel.',
      'The sample handler passes on text messages only.',
      WEBHOOK_PLAN,
      'The sample keeps chats in memory. Store them in your database before you go live.',
    ],
  },
  discord: {
    question: 'How does the Truplexy bot work in a Discord server?',
    answer:
      'You add Truplexy’s ready-made bot to your server from the dashboard. Members press “Open a ticket”, and the bot opens a private channel for them. Your assistant answers there first, from your knowledge base. When a person should help, a teammate takes over in Discord or from Tickets in the dashboard.',
    effort: 'One click, no code',
    steps: [
      ['Add your knowledge', 'Upload files or write a few articles, so the bot has something to answer from.'],
      ['Add the bot', 'Open Integrations → Discord and choose Add to Discord.'],
      ['Pick your server', 'Discord asks which server you manage and which permissions to approve, then brings you back.'],
      ['Open a test ticket', 'Press “Open a ticket” in your server and ask a question.'],
    ],
    limits: [
      'You need permission to manage the server you add it to.',
      'It answers in tickets, not in your open channels.',
      'Tickets and AI replies need an active plan. Moderation commands and welcome messages work without one.',
      'It asks to manage channels and roles for tickets, and to kick, ban, time out and delete messages for moderation.',
    ],
  },
  whatsapp: {
    question: 'How does an AI chatbot work on WhatsApp Business?',
    answer:
      'Truplexy connects to your WhatsApp Business number through your own Meta app. Customers message the number as usual, and the assistant answers from your knowledge base, day or night. When a person should help, your team replies from Tickets and the customer gets it in the same WhatsApp chat.',
    effort: 'A good part of a day, the first time',
    steps: [
      ['Get Meta ready', `${META_ACCOUNT} You also need a business portfolio and a phone number.`],
      ['Create a Meta app', 'Choose the Business messaging use case “Connect with customers through WhatsApp”.'],
      ['Copy the two IDs', 'The Phone Number ID and the WhatsApp Business Account ID, which Meta also calls the Messaging account ID.'],
      ['Make a token that doesn’t expire', 'Add a system user, give it your app and your WhatsApp account, and generate a token with its expiration set to Never.'],
      ['Connect in Truplexy', 'Open Integrations → WhatsApp and enter the two IDs, the token and the app secret.'],
      ['Publish the app and add the webhook', 'Meta delivers no messages until the app is published. Then paste the callback URL and verify token from Truplexy.'],
      ['Send a test message', 'Write to the number from your own phone. The status in the dashboard changes to Receiving messages.'],
    ],
    limits: [
      META_WINDOW,
      'Truplexy doesn’t send template messages, so it can’t start a conversation or write first.',
      'The number can’t be in use in the WhatsApp or WhatsApp Business app. Delete it there first.',
      'Meta’s free test number only talks to five phone numbers you add. Use your own number for customers.',
      'Meta may charge its own fees, separate from your Truplexy plan.',
    ],
  },
  messenger: {
    question: 'How does AI support work on Facebook Messenger?',
    answer:
      'Truplexy connects to your Facebook Page through your own Meta app. When someone messages the Page, the assistant answers in Messenger from your knowledge base. When a person should help, the conversation becomes a ticket with everything said so far, and your team’s reply arrives in the same Messenger chat.',
    effort: 'Guided, plus Meta’s app review',
    steps: [
      ['Get Meta ready', `${META_ACCOUNT} Your Page has to be in a business portfolio you fully control.`],
      ['Create a Meta app', 'Choose “Engage with customers on Messenger from Meta”, then add the `pages_read_engagement` permission.'],
      ['Make a token that doesn’t expire', META_TOKEN],
      ['Connect in Truplexy', 'Open Integrations → Messenger and enter the Page ID, the token and the app secret.'],
      ['Add the webhook and its events', 'Paste the callback URL and verify token, then subscribe the Page to `messages` and `messaging_postbacks`.'],
      ['Test, then ask for review', 'Message the Page yourself. When it answers, publish the app and request `pages_messaging` in App Review.'],
    ],
    limits: [
      META_REVIEW,
      META_WINDOW,
      'Meta may ask you to verify your business and send a short screen recording.',
      'Meta may charge its own fees, separate from your Truplexy plan.',
    ],
  },
  instagram: {
    question: 'How does AI support work in Instagram DMs?',
    answer:
      'Truplexy connects to your Instagram professional account through your own Meta app and the Facebook Page it is linked to. The assistant answers Direct messages from your knowledge base and product catalog. When a person should help, your team replies from Tickets, and the customer reads it in Direct.',
    effort: 'Guided, plus Meta’s app review',
    steps: [
      ['Get Meta ready', META_ACCOUNT],
      ['Link Instagram to your Page', 'Connect the professional account under the Page’s Linked accounts, then turn on “Allow access to messages” in the Instagram app.'],
      ['Create a Meta app', 'Choose both the Messenger and the Instagram use cases, then add the permissions the guide lists.'],
      ['Make a token that doesn’t expire', META_TOKEN],
      ['Connect in Truplexy', 'Open Integrations → Instagram and enter the Page ID, the token and the app secret.'],
      ['Add the webhook and its events', 'Paste the callback URL and verify token, then subscribe to `messages` and `messaging_postbacks`.'],
      ['Test, then ask for review', 'Write from a personal account linked to the Facebook account that made the app. Then publish and request App Review.'],
    ],
    limits: [
      'It needs a professional account (business or creator) linked to a Facebook Page. Personal accounts can’t connect.',
      META_REVIEW,
      META_WINDOW,
      'Meta may charge its own fees, separate from your Truplexy plan.',
    ],
  },
  email: {
    question: 'How does AI email support work?',
    answer:
      'You route your support address to an inbound mail service, which passes each email to a small handler on your server. The handler asks Truplexy, which answers from your knowledge base, and emails the reply in the same thread. When a person should help, the thread becomes a ticket for your team.',
    effort: 'A developer and a server',
    steps: [
      ['Issue a chat key', 'In the dashboard, open Integrations → Add a channel → Email, and keep the key on your server.'],
      ['Route your support address', 'Send it to an inbound mail service such as Postmark, SendGrid or Mailgun.'],
      ['Add the handler', 'Copy the sample for Node.js, Python, PHP or Go. It uses Postmark’s field names.'],
      ['Keep threads together', 'Use the thread’s Message-ID, or the sender’s address, to find the conversation.'],
      ['Send your team’s replies back', 'Set up the webhook, so what your team writes in Tickets goes out by email.'],
    ],
    limits: [
      'It needs a server reachable over https, and a way to send email from it.',
      WEBHOOK_PLAN,
      'Mail services retry when an answer is slow. Answer them first, then call Truplexy.',
      'The sample handler passes on text, not attachments.',
    ],
  },
  shopify: {
    question: 'How does an AI chatbot work on a Shopify store?',
    answer:
      'You install the Truplexy app on your store and turn on the chat in your theme. Shoppers ask in a chat window on every page. The assistant answers from your knowledge base, looks up order status and searches your products. When an order needs changing, it hands the conversation to your team.',
    effort: 'One click, then one switch in your theme',
    steps: [
      ['Connect your store', 'Open Integrations → Shopify, enter your store’s address and approve the Truplexy app.'],
      ['Turn on the chat', 'Open your theme editor, check that Truplexy chat is on under App embeds, and press Save.'],
      ['Turn on order lookups', 'Under Tools, switch on order status. It is off until you do. Product suggestions work by themselves.'],
      ['Match your brand', 'Set the title, greeting, colour, picture and position under Integrations → Chat widget.'],
      ['Ask it about an order', 'Open your store, sign in and ask about an order of your own.'],
    ],
    limits: [
      'The assistant reads orders. It can’t change, cancel or refund one.',
      'An order is only shown when the order number and the email on it match.',
      'It answers policy questions from the articles you add, so add your shipping and returns pages first.',
      'You can hide the chat at any time without uninstalling the app.',
    ],
  },
  woocommerce: {
    question: 'How does an AI chatbot work on WooCommerce?',
    answer:
      'One WordPress plugin adds the chat to every page of your store. Once you connect the store in the dashboard, the assistant can look up orders and search your products, as well as answer from your knowledge base. Access is read-only, so anything that changes an order goes to your team.',
    effort: 'One plugin and one approval',
    steps: [
      ['Install the plugin', 'In WordPress, open Plugins → Add New → Upload Plugin, choose `truplexy-chat.zip` and activate it.'],
      ['Paste your chat key', 'The plugin opens its settings page. It says Connected when the key works.'],
      ['Connect the store', 'In the Truplexy dashboard, connect WooCommerce. Your store asks you to approve read-only access.'],
      ['Turn on order lookups', 'Under Tools, switch on order status. It is off until you do. Product suggestions work by themselves.'],
      ['Ask it about an order', 'Use an order number and the email it was placed with.'],
    ],
    limits: [
      'The assistant reads orders. It can’t change, cancel or refund one.',
      'An order is only shown when the email matches its billing email.',
      'Your store has to be on https.',
      'Tracking details need the Shipment Tracking extension.',
    ],
  },
  wordpress: {
    question: 'How do you add an AI chatbot to WordPress?',
    answer:
      'Upload the Truplexy Chat plugin, activate it and paste your chat key. The plugin adds a chat button to every page by itself, with no theme edits and no code. The assistant answers from your knowledge base, and your team’s replies appear in the same chat. The key stays on your WordPress server.',
    effort: 'One plugin, no code',
    steps: [
      ['Download the plugin', 'Get `truplexy-chat.zip` from the setup guide.'],
      ['Upload and activate it', 'In WordPress, open Plugins → Add New → Upload Plugin and choose the zip.'],
      ['Paste your chat key', 'The settings page opens by itself. It says Connected when the key works.'],
      ['Match your brand', 'Set the title, greeting, colour, picture and position under Integrations → Chat widget in Truplexy.'],
      ['Ask it something', 'Open any page of your site and try the chat.'],
    ],
    limits: [
      'Your site has to allow plugin uploads and the WordPress REST API. Some security plugins block it.',
      'The key is saved in your database. To keep it out, define `TRUPLEXY_CHAT_KEY` in `wp-config.php`.',
      'Photos need widget 0.4.20 or later: one per message, no other files.',
      'Order lookups need WooCommerce and one more step in the dashboard.',
    ],
  },
};

export const LIVE_IDS = Object.keys(SETUP) as LiveChannelId[];
export const setupFor = (id: OverviewId): ChannelSetup | undefined => (SETUP as Partial<Record<OverviewId, ChannelSetup>>)[id];
