import type { ChannelId } from './channels';

/**
 * Use-case pages (/solutions): what Truplexy does for one job, in the words
 * someone would search for. Every statement restates what the product does
 * today (see kb/ and the channel registry); no results, percentages, customer
 * names or comparisons with other products. Each page says plainly what the
 * product can't do, which is part of why it is worth reading.
 */
export type SolutionId =
  | 'online-stores'
  | 'after-hours'
  | 'unified-inbox'
  | 'human-handoff'
  | 'whatsapp-messenger-instagram'
  | 'knowledge-base';

interface FlowText {
  label: string;
  title: string;
  text: string;
}

export interface Solution {
  /** <title>: the phrase someone would search for, then the brand. 60 characters or fewer. */
  seoTitle: string;
  /** Meta description: 160 characters or fewer. */
  description: string;
  /** Name in breadcrumbs and cards. */
  name: string;
  /** One line for cards. */
  blurb: string;
  /** The H1. */
  heading: string;
  /** The lede under the H1. */
  lede: string;
  /** What Truplexy does for this job. */
  does: string[];
  /** The three-step diagram. */
  flow: [FlowText, FlowText, FlowText];
  flowLabel: string;
  /** Channels this job usually runs on. */
  channels: ChannelId[];
  /** What to know first: limits, setup effort, rules of the platforms involved. */
  limits: string[];
  /** Questions people ask, answered in full (also the page's FAQPage). */
  faq: [question: string, answer: string][];
  related: SolutionId[];
}

export const SOLUTIONS: Record<SolutionId, Solution> = {
  'online-stores': {
    seoTitle: 'AI Customer Support for Online Stores | Truplexy',
    description:
      'An AI assistant for your Shopify or WooCommerce store: answers shoppers, suggests products, and hands over to your team when a person should help.',
    name: 'Online stores',
    blurb: 'Answer shoppers and suggest products in your Shopify or WooCommerce chat.',
    heading: 'AI customer support for your online store',
    lede: 'Shoppers ask where their order is, what is in stock and how returns work. Truplexy answers in your store’s chat, suggests products, looks up orders on WooCommerce (coming soon on Shopify), and brings in your team when a person should help.',
    does: [
      'Adds a chat to every page of your store: install the Truplexy app on Shopify, or the Truplexy Chat plugin on WooCommerce and WordPress.',
      'Looks up order status on WooCommerce, with the permissions you approve when you connect the store. Coming soon on Shopify.',
      'Suggests products from your store with picture, price, stock and link, and can search from a photo a shopper sends.',
      'Answers shipping, returns and other policy questions from the articles you add to your knowledge base.',
      'Hands over to your team with the conversation attached, so nobody asks the shopper to repeat themselves.',
    ],
    flow: [
      { label: 'Shopper', title: 'Asks in the store chat', text: 'Where is my order? Is it in stock? Nothing to install on their side.' },
      { label: 'Truplexy', title: 'Finds the answer', text: 'Answers from your knowledge, suggests products and, on WooCommerce, looks up the order.' },
      { label: 'Your team', title: 'Steps in when needed', text: 'Takes over from the inbox with the conversation in front of them.' },
    ],
    flowLabel: 'A shopper asks a question in the chat on your store, Truplexy answers from your knowledge and your store, and your team steps in from the inbox when needed.',
    channels: ['shopify', 'woocommerce', 'wordpress', 'instagram'],
    limits: [
      'The assistant reads orders. It cannot change or cancel them.',
      'Order lookups work on WooCommerce today and are coming soon on Shopify.',
      'It is told never to invent prices, features or links, but it can still be wrong, so your team can read and correct any conversation.',
    ],
    faq: [
      ['Does it work with Shopify?', 'Yes. Install the Truplexy app from Integrations in the dashboard, approve the permissions, and turn on the chat in your theme. Shopify is included on every plan.'],
      ['Does it work with WooCommerce?', 'Yes. Install the Truplexy Chat plugin, connect your WooCommerce store in the dashboard, then turn on the order and product lookups under Tools.'],
      ['Can the assistant change or cancel an order?', 'No. Its built-in order tool is read-only.'],
    ],
    related: ['after-hours', 'human-handoff', 'knowledge-base'],
  },

  'after-hours': {
    seoTitle: '24/7 AI Customer Support for Out-of-Hours | Truplexy',
    description:
      'Answer customers outside business hours on website chat, WhatsApp, Instagram and email, and leave your team a clear queue of what needs a person.',
    name: 'Out of hours',
    blurb: 'Answer at any hour, and leave your team what needs a person.',
    heading: 'Answer customers when your team is offline',
    lede: 'Questions don’t wait for office hours. Truplexy answers from your own knowledge at any hour, and anything that needs a person is waiting in the inbox when your team is back.',
    does: [
      'Replies on every connected channel at any hour, in your team’s tone, from the knowledge you have added.',
      'Answers a greeting or a thank-you instantly, and that reply doesn’t count against your reply allowance.',
      'Escalates to a person when it can’t help. The conversation appears under Escalated in the inbox with its whole history.',
      'Gives your team a Needs reply tab, so the morning starts with what actually needs a person.',
      'Closes tickets with no activity by themselves after the number of hours you choose.',
    ],
    flow: [
      { label: 'Customer', title: 'Writes at any hour', text: 'On website chat, WhatsApp, Instagram, email or any other connected channel.' },
      { label: 'Truplexy', title: 'Answers from your knowledge', text: 'Says so and offers a person when it can’t find a reliable answer.' },
      { label: 'Your team', title: 'Picks up what needs a person', text: 'Starts from the Needs reply and Escalated tabs, with the history attached.' },
    ],
    flowLabel: 'A customer writes outside business hours, Truplexy answers from your knowledge, and your team picks up what needs a person when they are back.',
    channels: ['web', 'whatsapp', 'instagram', 'messenger', 'email'],
    limits: [
      'When the assistant isn’t sure, it says so, asks a clarifying question or offers a person instead of guessing.',
      'On WhatsApp, Messenger and Instagram, your team can reply only within 24 hours of the customer’s last message. That is Meta’s rule.',
      'Answers are as good as the knowledge you add. English retrieves best.',
    ],
    faq: [
      ['Does it answer around the clock?', 'The assistant answers whenever a customer writes, on any connected channel. Your team handles escalations when they are online.'],
      ['What happens when it can’t answer?', 'It says so, asks a clarifying question or offers a person. An escalated conversation waits in the inbox with its full history.'],
      ['Is there a limit on replies?', 'Each plan includes a monthly allowance of AI replies: about 600 tickets a month on Starter and about 3,000 on Pro. The pricing page has the details.'],
    ],
    related: ['human-handoff', 'unified-inbox', 'online-stores'],
  },

  'unified-inbox': {
    seoTitle: 'Unified Inbox for Customer Support | Truplexy',
    description:
      'One inbox for website chat, WhatsApp, Messenger, Instagram, Telegram, Discord and email, with one history per customer and AI summaries.',
    name: 'Unified inbox',
    blurb: 'Every channel in one inbox, with one history per customer.',
    heading: 'One support inbox for every channel',
    lede: 'Stop switching between apps. Every conversation, whichever channel it started on, lands in one inbox with the customer’s full history.',
    does: [
      'Brings website chat, WhatsApp, Messenger, Instagram, Telegram, Discord and email into one inbox of tickets.',
      'Keeps one history per customer across channels, matched by contacts such as an email address or phone number.',
      'Shows Needs reply and Escalated tabs, so you see what needs a person first.',
      'Writes a short summary of an escalated conversation on request, and drafts a reply your agent can edit before sending.',
      'Can assign tickets automatically to available teammates, by support role or in turn.',
      'Includes conversation analytics on every plan, such as AI replies and how many conversations the AI resolved.',
    ],
    flow: [
      { label: 'Customer', title: 'Writes on any channel', text: 'They use the app they already use. No new account.' },
      { label: 'Truplexy', title: 'One ticket, one history', text: 'Matches the person across channels and answers from your knowledge.' },
      { label: 'Your team', title: 'Replies from one inbox', text: 'The reply goes back on the channel the customer wrote on.' },
    ],
    flowLabel: 'A customer writes on any channel, Truplexy keeps one history per person, and your team replies from one inbox.',
    channels: ['web', 'whatsapp', 'messenger', 'instagram', 'telegram', 'discord', 'email'],
    limits: [
      'Team size depends on the plan: up to 10 members on Starter and 25 on Pro; Enterprise allows up to 500.',
      'On WhatsApp, Messenger and Instagram, your team can reply only within 24 hours of the customer’s last message.',
    ],
    faq: [
      ['Does a customer who writes on two channels count as two people?', 'No. Truplexy keeps one history per customer across channels, matched by contacts such as an email address or phone number.'],
      ['Can I export tickets?', 'Yes. Tickets can be exported from the dashboard as a CSV or a zip.'],
      ['Can the assistant draft replies for my team?', 'Yes. Suggest reply drafts an answer in the ticket composer, with an optional hint. Nothing is sent until the agent presses Send, and each draft counts as one AI reply.'],
    ],
    related: ['human-handoff', 'whatsapp-messenger-instagram', 'after-hours'],
  },

  'human-handoff': {
    seoTitle: 'AI Customer Support with Human Handoff | Truplexy',
    description:
      'An AI assistant that hands the conversation to your team with the full history, so customers are never stuck talking to a bot.',
    name: 'Human handoff',
    blurb: 'Hand over to a person with the whole conversation attached.',
    heading: 'AI customer support that hands over to a person',
    lede: 'A chatbot with no way to reach a person leaves customers stuck. Truplexy hands over with the whole conversation attached, and the customer stays on the channel they started on.',
    does: [
      'Escalates a conversation to your team, with its full history and context, in the same inbox.',
      'Pauses the assistant on that conversation, so it never talks over your teammate.',
      'Lets a teammate take over in one click. The customer sees a notice such as “Name has joined and will reply here.”',
      'Lets the person hand the chat back, and the customer sees that too.',
      'Summarises the conversation and drafts a reply on request. Nothing is sent until the agent presses Send.',
    ],
    flow: [
      { label: 'Customer', title: 'Needs a person', text: 'They ask for one, or the assistant sees it can’t help.' },
      { label: 'Truplexy', title: 'Hands over with context', text: 'Escalates the ticket and pauses the assistant on it.' },
      { label: 'Your team', title: 'Takes over in one click', text: 'Replies on the customer’s own channel, with the whole conversation in front of them.' },
    ],
    flowLabel: 'A customer needs a person, Truplexy escalates the ticket with its history, and your team takes over in one click.',
    channels: ['web', 'whatsapp', 'messenger', 'email'],
    limits: [
      'A teammate must take over before replying to an escalated conversation.',
      'Each drafted reply counts as one AI reply against your monthly allowance.',
      'On WhatsApp, Messenger and Instagram, your team can reply only within 24 hours of the customer’s last message.',
    ],
    faq: [
      ['Does the assistant keep replying after a teammate joins?', 'No. Escalating pauses the assistant on that conversation until it is handed back.'],
      ['Does the customer have to switch channels?', 'No. The customer keeps talking on the channel they started on, and your team’s replies go back there.'],
      ['Can my team see what was said before the handoff?', 'Yes. The conversation arrives in the inbox with its full history, and Generate summary writes a short recap of an escalated ticket.'],
    ],
    related: ['unified-inbox', 'after-hours', 'knowledge-base'],
  },

  'whatsapp-messenger-instagram': {
    seoTitle: 'AI Assistant for WhatsApp, Messenger, Instagram | Truplexy',
    description:
      'Answer WhatsApp, Facebook Messenger and Instagram DMs with an AI assistant, connected through your own Meta app and managed from one inbox.',
    name: 'WhatsApp, Messenger and Instagram',
    blurb: 'Answer Meta’s messaging apps from one inbox, through your own Meta app.',
    heading: 'An AI assistant for WhatsApp, Messenger and Instagram',
    lede: 'Connect your WhatsApp Business number, your Facebook Page and your Instagram professional account. Truplexy answers from your knowledge, and every conversation lands in one inbox for your team.',
    does: [
      'Answers customers on your WhatsApp Business number, your Facebook Page and your Instagram professional account.',
      'Connects through your own Meta app, from Integrations in the dashboard, with a step-by-step guide.',
      'Answers from your knowledge base, and hands the conversation to your team when needed.',
      'Sends your team’s replies back on the channel the customer started on.',
      'Is included on the Starter and Pro plans.',
    ],
    flow: [
      { label: 'Customer', title: 'Messages you on Meta', text: 'On WhatsApp, Messenger or Instagram Direct, as they always do.' },
      { label: 'Truplexy', title: 'Answers through your Meta app', text: 'From your knowledge, and hands over when a person should help.' },
      { label: 'Your team', title: 'Replies from the inbox', text: 'One inbox for all three, and the reply goes back on the same app.' },
    ],
    flowLabel: 'A customer messages you on WhatsApp, Messenger or Instagram, Truplexy answers through your Meta app, and your team replies from one inbox.',
    channels: ['whatsapp', 'messenger', 'instagram'],
    limits: [
      'It is not one-click. It goes through your own Meta app, so plan a good part of a day the first time, especially for WhatsApp Business verification.',
      'Instagram works only with professional accounts connected to a Facebook Page, not personal accounts.',
      'Your team can’t write to a customer more than 24 hours after their last message, and Truplexy doesn’t send template messages.',
      'Meta or other platforms may charge their own fees. Truplexy doesn’t refund third-party fees.',
    ],
    faq: [
      ['Do I need the WhatsApp Business app?', 'No. Meta walks you through adding a business phone number to the WhatsApp Business Platform, or picking one you already have.'],
      ['Can I use a personal Instagram account?', 'No. Instagram only offers messaging to professional accounts connected to a Facebook Page.'],
      ['Do these channels cost extra?', 'Truplexy includes WhatsApp, Messenger and Instagram on Starter and Pro. Meta or other platforms may charge their own fees.'],
    ],
    related: ['unified-inbox', 'after-hours', 'human-handoff'],
  },

  'knowledge-base': {
    seoTitle: 'AI Chatbot That Answers From Your Own Docs | Truplexy',
    description:
      'Upload articles, PDFs and FAQ spreadsheets and Truplexy answers customers from them, with the source shown, instead of guessing.',
    name: 'Your knowledge, your answers',
    blurb: 'Answer from your own articles and files, with the source attached.',
    heading: 'An AI chatbot that answers from your own knowledge',
    lede: 'Write articles or upload files, and the assistant answers from them in your words, with the source attached. When it can’t find a reliable answer, it says so.',
    does: [
      'Takes articles written in Markdown, or uploaded Markdown, text, CSV, JSON, HTML, PDF and Word files.',
      'Turns an FAQ spreadsheet (CSV or JSON) into one section per row.',
      'Shows customers the sources an answer came from, when you add a source link.',
      'Lets you test what the assistant finds with a retrieval test, without generating an answer.',
      'Learns from closed tickets: resolved conversations become suggested question-and-answer drafts that your team reviews and approves.',
      'Uses a new article right away for keyword matches, and by meaning after a minute or two.',
    ],
    flow: [
      { label: 'Your team', title: 'Adds knowledge', text: 'Articles you write, or files and FAQ spreadsheets you upload.' },
      { label: 'Truplexy', title: 'Finds the right passage', text: 'Answers in the passage’s own words, or says it isn’t sure.' },
      { label: 'Customer', title: 'Gets an answer with its source', text: 'Or a person, when the answer isn’t in your knowledge.' },
    ],
    flowLabel: 'Your team adds knowledge, Truplexy finds the right passage for each question, and the customer gets an answer with its source.',
    channels: ['web', 'email', 'telegram', 'whatsapp'],
    limits: [
      'There is no import from a website URL. Add articles or upload files.',
      'English retrieves best. Customers can ask in other languages, but the closest passages are matched with lower confidence.',
      'Each bot holds up to 300 documents on Starter and 1,000 on Pro.',
      'The assistant is told never to invent prices, features or links, but it can still be wrong, so your team can read and correct any conversation.',
    ],
    faq: [
      ['Which files can I upload?', 'Markdown, text, CSV, JSON, HTML, PDF and Word (.docx). Text files can be up to 5 MB, and HTML, PDF and Word files up to 25 MB.'],
      ['Can I upload an FAQ spreadsheet?', 'Yes. A CSV or JSON file becomes one section per row. The question column can be named title, question, name, topic or subject, and the answer column content, answer, body, text or description.'],
      ['Does the assistant make things up?', 'It is told to answer in the passages’ own words and never invent prices, features or links. It can still be wrong, so your team can read and correct any conversation.'],
    ],
    related: ['online-stores', 'human-handoff', 'after-hours'],
  },
};

export const SOLUTION_IDS = Object.keys(SOLUTIONS) as SolutionId[];
