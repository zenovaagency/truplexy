import type { SolutionId } from './solutions';

/**
 * Blog articles. Like the use-case pages, every statement restates what the
 * product does today (see kb/): setup steps, limits and plan facts only. No
 * results, statistics, customer stories or claims about other products.
 * Newest first on /blog is decided by `published`.
 */
export interface Block {
  /** The section heading (an H2). */
  h: string;
  p?: string[];
  /** Numbered steps. */
  steps?: string[];
  list?: string[];
}

export interface Post {
  slug: string;
  /** <title>: 60 characters or fewer. */
  seoTitle: string;
  /** The H1. */
  title: string;
  /** Meta description: 160 characters or fewer. */
  description: string;
  /** ISO 8601 with a timezone. */
  published: string;
  updated?: string;
  /** Opening paragraph, shown under the H1. */
  intro: string;
  blocks: Block[];
  faq?: [question: string, answer: string][];
  related: SolutionId[];
}

export const POSTS: Post[] = [
  {
    slug: 'connect-whatsapp-business-to-an-ai-assistant',
    seoTitle: 'Connect WhatsApp Business to an AI Assistant | Truplexy',
    title: 'How to connect WhatsApp Business to an AI support assistant',
    description:
      'What to gather from Meta, the steps to connect your WhatsApp Business number to Truplexy, and the 24-hour reply rule to plan around.',
    published: '2026-12-09T09:00:00Z',
    intro:
      'Truplexy answers customers on your WhatsApp Business number through your own Meta app. This guide covers what to gather first, the steps in order, and the limits to plan around. It is not a one-click setup, so give it a good part of a day the first time.',
    blocks: [
      {
        h: 'Before you start',
        list: [
          'A Truplexy account, and a bot with some knowledge added. A few articles or an FAQ file are enough to test with.',
          'A business phone number on the WhatsApp Business Platform. Meta walks you through adding one, or picking one you already have. You don’t need the WhatsApp Business app.',
          'Time. WhatsApp Business verification is usually the slow part.',
        ],
      },
      {
        h: 'What you need from Meta',
        p: ['Because Truplexy connects through your own Meta app, you will be asked for four details:'],
        list: ['The Phone number ID', 'The WhatsApp Business Account ID', 'A system-user access token', 'The app secret'],
      },
      {
        h: 'The steps',
        steps: [
          'In the Truplexy dashboard, create a bot and add some knowledge under Knowledge.',
          'Open Integrations, choose Add a channel, then WhatsApp.',
          'Follow the step-by-step guide in the dashboard. It walks you through Meta’s side of the setup.',
          'Enter the four details from Meta when the guide asks for them.',
          'Test the assistant on the playground, then switch the channel on.',
        ],
      },
      {
        h: 'What happens next',
        p: [
          'The assistant answers from your knowledge base and hands the conversation to your team when a person should help. Every conversation lands in the Truplexy inbox, and your team’s replies go back to the customer on WhatsApp.',
        ],
      },
      {
        h: 'Limits to plan around',
        list: [
          'Your team can’t write to a customer more than 24 hours after the customer’s last message, and Truplexy doesn’t send template messages. The assistant replies within the window.',
          'Meta or other platforms may charge their own fees. Truplexy doesn’t refund third-party fees.',
          'WhatsApp is included on the Starter and Pro plans.',
        ],
      },
    ],
    faq: [
      ['Do I need the WhatsApp Business app?', 'No. Meta walks you through adding a business phone number to the WhatsApp Business Platform, or picking one you already have.'],
      ['How long does setup take?', 'Plan a good part of a day the first time, especially for WhatsApp Business verification.'],
    ],
    related: ['whatsapp-messenger-instagram', 'human-handoff'],
  },

  {
    slug: 'turn-an-faq-spreadsheet-into-an-ai-support-chatbot',
    seoTitle: 'Turn an FAQ Spreadsheet Into an AI Support Bot | Truplexy',
    title: 'How to turn an FAQ spreadsheet into an AI support chatbot',
    description:
      'Upload a CSV or JSON FAQ to Truplexy and the assistant answers from it. How to format the file, test it and keep improving it.',
    published: '2026-12-09T09:05:00Z',
    intro:
      'If your answers already live in a spreadsheet, you are most of the way there. Truplexy turns a CSV or JSON file into searchable knowledge that the assistant answers from. Here is how to prepare the file, upload it and check what the assistant finds before customers do.',
    blocks: [
      {
        h: 'What the assistant answers from',
        p: [
          'The assistant answers from the knowledge you give it: articles you write and files you upload. It can show customers the sources an answer came from. When it can’t find a reliable answer it says so, asks a clarifying question, or offers a person instead of guessing.',
        ],
      },
      {
        h: 'Prepare the file',
        list: [
          'Use a CSV or JSON file with one row per question.',
          'Name the question column title, question, name, topic or subject.',
          'Name the answer column content, answer, body, text or description.',
          'Keep each answer short and self-contained. Short sections with clear headings retrieve best.',
          'Write in English if you can. English retrieves best; other languages match with lower confidence.',
          'Keep text files under 5 MB.',
        ],
      },
      {
        h: 'Upload it',
        steps: [
          'In the dashboard, open Knowledge.',
          'Upload the file. Each row becomes one section.',
          'If you upload the same content twice, Truplexy detects it and doesn’t add a duplicate. A file with the same name as an existing one replaces it.',
        ],
      },
      {
        h: 'Test it before customers do',
        steps: [
          'Use the retrieval test on the Knowledge page. It shows which passages a question matches, without generating an answer.',
          'Try real questions from your inbox on the playground.',
          'Fix weak rows: rewrite the answer, or split it into two rows.',
        ],
        p: ['A new article is available right away for keyword matches, and by meaning after a minute or two.'],
      },
      {
        h: 'Keep improving it',
        p: [
          'Learn from closed tickets turns resolved conversations into suggested question-and-answer drafts. Your team reviews and approves each one, and Train bot adds the approved drafts to the knowledge base. Each draft counts as one AI reply.',
        ],
      },
      {
        h: 'Limits',
        list: [
          'Each bot holds up to 300 documents on Starter and 1,000 on Pro.',
          'There is no import from a website URL. Add articles or upload files.',
          'The assistant is told never to invent prices, features or links, but it can still be wrong. Your team can read and correct any conversation.',
        ],
      },
    ],
    faq: [
      ['Which file types can I upload?', 'Markdown, text, CSV, JSON, HTML, PDF and Word (.docx). Text files can be up to 5 MB, and HTML, PDF and Word files up to 25 MB.'],
      ['Can I import my website by URL?', 'No. There is no URL import. Add articles or upload files.'],
    ],
    related: ['knowledge-base', 'human-handoff'],
  },

  {
    slug: 'add-ai-support-chat-to-your-shopify-store',
    seoTitle: 'Add AI Support Chat to Your Shopify Store | Truplexy',
    title: 'How to add an AI support chat to your Shopify store',
    description:
      'Install the Truplexy app, approve order access, turn on order and product lookups, and style the chat. What it can and can’t do for shoppers.',
    published: '2026-12-09T09:10:00Z',
    intro:
      'Truplexy puts a chat on every page of your Shopify storefront. It answers shoppers from your knowledge, looks up their orders and searches your products. When a person should help, your team takes over with the conversation attached. No code is needed.',
    blocks: [
      {
        h: 'What you get',
        list: [
          'A chat on every storefront page, styled to match your store.',
          'Order status for signed-in customers, with the permissions you approve when you connect the store.',
          'Product suggestions with picture, price, stock and link.',
          'Handoff to your team with the conversation attached.',
        ],
      },
      {
        h: 'Set it up',
        steps: [
          'In the Truplexy dashboard, add your shipping and returns policies as articles under Knowledge.',
          'Open Integrations → Shopify and install the Truplexy app on your store. Approve the permissions when Shopify asks.',
          'Turn on the chat in your theme.',
          'Under Tools, turn on order status. It is off until you do. Product suggestions work by themselves.',
          'Set the chat’s title, greeting, colour, picture and position under Integrations → Chat widget. There are 8 colour presets, or you can use any custom colour.',
          'Test the assistant on the playground, then switch the channel on.',
        ],
      },
      {
        h: 'What it can’t do',
        list: [
          'The assistant reads orders. It cannot change or cancel them.',
          'Order lookups work for signed-in customers; guests stay anonymous.',
          'It can still be wrong, so your team can read and correct any conversation.',
        ],
      },
      {
        h: 'Plans',
        p: ['Shopify is included on every plan. The pricing page lists the limits on each one, and Starter and Pro start with a 7-day free trial.'],
      },
    ],
    faq: [
      ['Do I need a developer?', 'Not for the dashboard, Discord, Shopify or WordPress.'],
      ['Can the assistant see any customer’s order?', 'No. Order lookups work for signed-in customers, with the permissions you approved when you connected the store.'],
    ],
    related: ['online-stores', 'knowledge-base'],
  },

  {
    slug: 'how-to-choose-ai-customer-support-software',
    seoTitle: 'How to Choose AI Customer Support Software | Truplexy',
    title: 'How to choose AI customer support software: a checklist',
    description:
      'Seven questions to ask before you pick an AI customer support tool: channels, sources, handoff, one inbox, limits, your data and a trial.',
    published: '2026-12-09T09:15:00Z',
    intro:
      'Most AI support tools demo well. The differences show up in the details: where it works, what it answers from, what happens when it is stuck, and what the limits really are. Here are seven questions to put to any tool, with how Truplexy answers each one.',
    blocks: [
      {
        h: '1. Does it work on the channels your customers use?',
        p: [
          'List where your customers actually write: website chat, WhatsApp, Instagram, email, a community. Check each one is supported today, not planned, and ask how it connects. Some channels go through the platform’s own app and take longer to set up.',
          'Truplexy works on website chat, WhatsApp, Messenger, Instagram, Telegram, Discord and email, and connects to Shopify, WooCommerce and WordPress. WhatsApp, Messenger and Instagram go through your own Meta app, so plan a good part of a day for the first setup.',
        ],
      },
      {
        h: '2. Does it answer from your own content, and show where from?',
        p: [
          'An assistant that answers from the internet at large will eventually state something about your business that isn’t true. Look for one that answers from your articles and files, and can show the source.',
          'Truplexy answers from the knowledge you add and can show customers the sources. It is told never to invent prices, features or links, but it can still be wrong, so your team can read and correct any conversation.',
        ],
      },
      {
        h: '3. What happens when it can’t answer?',
        p: [
          'This is the question that matters most. Ask to see a conversation where the assistant doesn’t know. A good one says so and brings in a person, with the history attached, instead of looping.',
          'Truplexy says so, asks a clarifying question or offers a person. A handoff opens a ticket in the inbox with the whole conversation, and pauses the assistant until a teammate takes over.',
        ],
      },
      {
        h: '4. Is there one inbox and one history per customer?',
        p: [
          'If every channel has its own inbox, your team is back to switching between apps, and the same customer is a stranger on each one.',
          'Truplexy brings every channel into one inbox and keeps one history per customer, matched by contacts such as an email address or phone number.',
        ],
      },
      {
        h: '5. What are the limits, and what does it really cost?',
        p: [
          'Ask what counts against the allowance, what the platform rules are on each channel, and whether third-party fees are included. For example, WhatsApp, Messenger and Instagram don’t let you write to a customer more than 24 hours after their last message.',
          'Truplexy lists its plans and limits on the pricing page: Starter at $29 a month and Pro at $79 a month, with Enterprise priced on request. Meta or other platforms may charge their own fees, which Truplexy doesn’t refund.',
        ],
      },
      {
        h: '6. Where does your data go, and can you delete it?',
        p: [
          'Ask how long conversation history is kept, who can see it, and what happens when you leave.',
          'With Truplexy, you can ask for your business to be deleted at any time. A deleted business can be restored for 30 days, and after that its records, knowledge files and search vectors are permanently erased.',
        ],
      },
      {
        h: '7. Can you try it before you commit?',
        p: [
          'Set up your real channel and your real knowledge, and test with questions from your own inbox.',
          'Truplexy offers a 7-day free trial of Starter and Pro. A payment method is required to start, nothing is charged during the trial, and you pay nothing if you cancel before it ends.',
        ],
      },
    ],
    related: ['human-handoff', 'unified-inbox'],
  },
];

export const postsNewestFirst = [...POSTS].sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
export const postBySlug = (slug: string) => POSTS.find((p) => p.slug === slug)!;
export const formatPostDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
