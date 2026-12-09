import type { SolutionId } from './solutions';

/**
 * Comparison pages (/compare). Two rules:
 *  1. Statements about Truplexy restate the product (kb/, the channel registry).
 *  2. A page about a named product may only state facts taken from that
 *     product's own public pages, each with its `source` link and `checked`
 *     date shown on the page. Anything that can't be sourced is left out.
 * Pages that compare Truplexy with a kind of tool, not a named product, need
 * no sources.
 */
export type CompareId = 'traditional-chatbot' | 'tidio' | 'intercom' | 'zendesk';

export interface CompareRow {
  /** What is being compared. */
  aspect: string;
  /** The other side: a kind of tool, or a named product. */
  other: string;
  truplexy: string;
}

export interface Compare {
  seoTitle: string;
  description: string;
  name: string;
  blurb: string;
  heading: string;
  lede: string;
  /** Column heading for the other side. */
  otherLabel: string;
  rows: CompareRow[];
  /** Where Truplexy is not the better fit, or has limits worth knowing. */
  honest: string[];
  /** Heading above `honest`. Defaults to "Where it takes more work". */
  honestHeading?: string;
  /** Public pages the "other" column is taken from, for named products. */
  sources?: { label: string; url: string }[];
  /** When those pages were last read (YYYY-MM-DD). */
  checked?: string;
  faq: [question: string, answer: string][];
  related: SolutionId[];
}

export const COMPARES: Record<CompareId, Compare> = {
  'traditional-chatbot': {
    seoTitle: 'AI Support Assistant vs Traditional Chatbot | Truplexy',
    description:
      'How an AI support assistant that answers from your knowledge and hands over to a person differs from a rule-based chatbot on one channel.',
    name: 'Traditional chatbot',
    blurb: 'How an AI assistant with handoff differs from a rule-based chatbot.',
    heading: 'Truplexy vs a traditional chatbot',
    lede: 'A typical rule-based chatbot lives on one channel and loops through canned answers. Here is how Truplexy differs, and where it takes more work.',
    otherLabel: 'A typical rule-based chatbot',
    rows: [
      {
        aspect: 'Where it runs',
        other: 'One channel, usually your website.',
        truplexy: 'Website chat, WhatsApp, Messenger, Instagram, Telegram, Discord and email, plus Shopify, WooCommerce and WordPress.',
      },
      {
        aspect: 'What it answers from',
        other: 'Canned answers you script in advance.',
        truplexy: 'Your own articles and files, with the source attached.',
      },
      {
        aspect: 'When it is stuck',
        other: 'Loops, or dead-ends with no way to reach a person.',
        truplexy: 'Says so, asks a clarifying question or offers a person, and hands over with the whole conversation.',
      },
      {
        aspect: 'Your team’s view',
        other: 'Separate tools for each channel.',
        truplexy: 'One inbox, with one history per customer across channels.',
      },
      {
        aspect: 'Keeping it current',
        other: 'Edit the script by hand.',
        truplexy: 'Edit or upload articles, and turn closed tickets into suggested answers your team approves.',
      },
    ],
    honest: [
      'A script is predictable. Truplexy answers from your knowledge, and it can still be wrong, so your team can read and correct any conversation.',
      'Setup takes more than writing a script. You add knowledge, and WhatsApp, Messenger and Instagram go through your own Meta app, which takes a good part of a day the first time.',
      'English retrieves best. Customers can ask in other languages, but the closest passages are matched with lower confidence.',
    ],
    faq: [
      ['Is Truplexy a chatbot?', 'It is an AI customer support platform: an assistant on every channel you use, and one inbox where your team manages every conversation and takes over when a person should help.'],
      ['Can I keep my existing scripted answers?', 'Yes. Add them as articles, or upload them as an FAQ spreadsheet (CSV or JSON). The assistant answers from them.'],
    ],
    related: ['human-handoff', 'knowledge-base', 'unified-inbox'],
  },
  tidio: {
    seoTitle: 'Truplexy vs Tidio: Pricing and Channels | Truplexy',
    description:
      'Truplexy and Tidio side by side: how each prices AI support, which channels each lists, handoff and trial terms, from their own public pages.',
    name: 'Tidio',
    blurb: 'Pricing, channels, handoff and trial terms, from each product’s own pages.',
    heading: 'Truplexy vs Tidio',
    lede: 'Both put an AI assistant on your customer channels and hand over to a person. Here is how the pricing and channels compare, using what each product states on its own pages.',
    otherLabel: 'Tidio',
    honestHeading: 'Where Tidio may suit you better',
    rows: [
      { aspect: 'Pricing', other: 'Starter $33 a month and Growth from $63 a month, shown with annual billing (Starter “Billed annually: $390 /yr.”). Plus starts at $300 a month plus monthly usage.', truplexy: 'Starter $29 a month ($23 a month billed yearly) and Pro $79 a month ($63 a month billed yearly). Priced per plan, not per seat.' },
      { aspect: 'How AI use is limited', other: 'A monthly allowance of conversations; “AI and human conversations share one plan limit” (Starter: 50, Growth: from 100).', truplexy: 'Each plan includes a monthly allowance of AI replies: about 600 tickets on Starter and about 3,000 on Pro.' },
      { aspect: 'Channels listed', other: 'Website live chat, email, Messenger, Instagram and WhatsApp.', truplexy: 'Website chat, WhatsApp, Messenger, Instagram, Telegram, Discord and email, plus Shopify, WooCommerce and WordPress. WhatsApp, Messenger and Instagram go through your own Meta app.' },
      { aspect: 'Human handoff', other: '“Human handoff from Lyro: Included.”', truplexy: 'Hands over to your team with the whole conversation, in one inbox.' },
      { aspect: 'Free trial', other: '“7-day free trial” on paid plans, with “no credit card required.”', truplexy: '7-day free trial of Starter and Pro. A payment method is required to start, and nothing is charged during the trial.' },
    ],
    honest: [
      'Tidio’s trial doesn’t ask for a payment method. Truplexy’s does.',
      'The two measure usage differently: Tidio counts conversations, Truplexy counts AI replies (shown as estimated tickets). Compare them against your own volume, not the headline price.',
      'Tidio’s pricing page lists add-ons such as Flows, Inbox AI and Voice that this page doesn’t cover. Truplexy has no voice channel.',
    ],
    sources: [
      { label: 'Tidio pricing page', url: 'https://www.tidio.com/pricing/' },
    ],
    checked: '2026-12-09',
    faq: [
      ['Is Truplexy cheaper than Tidio?', 'It depends on your volume. The plans are priced differently (Tidio by conversations, Truplexy by AI replies), so the sensible comparison is your own monthly conversations against each allowance.'],
      ['Does Truplexy have a free trial?', 'Yes: 7 days on Starter and Pro. A payment method is required to start, and nothing is charged during the trial.'],
    ],
    related: ['unified-inbox', 'human-handoff', 'knowledge-base'],
  },

  intercom: {
    seoTitle: 'Truplexy vs Intercom Fin: Pricing and Channels | Truplexy',
    description:
      'Truplexy and Intercom’s Fin side by side: how each prices AI support, channels, handoff and trial terms, from their own public pages.',
    name: 'Intercom',
    blurb: 'How a flat plan compares with per-outcome pricing, from each product’s own pages.',
    heading: 'Truplexy vs Intercom',
    lede: 'Intercom prices its Fin AI agent per outcome and its helpdesk per seat. Truplexy prices a plan with an allowance of AI replies. Here is the difference, using what each product states on its own pages.',
    otherLabel: 'Intercom',
    honestHeading: 'Where Intercom may suit you better',
    rows: [
      { aspect: 'Pricing model', other: 'Fin AI Agent “$0.99 per outcome.” Helpdesk per seat: Essential $29 (new customers $19), Advanced $85 and Expert $132 per seat a month, shown with annual payment.', truplexy: 'Starter $29 a month ($23 a month billed yearly) and Pro $79 a month ($63 a month billed yearly). Priced per plan, not per seat.' },
      { aspect: 'How AI use is charged', other: '“You’re only charged at most once per conversation.” “If Fin can’t answer … or if at any point the customer asks to speak to a human, you pay nothing.” “Minimum monthly commitment applies (e.g. 50 outcomes).”', truplexy: 'Each plan includes a monthly allowance of AI replies: about 600 tickets on Starter and about 3,000 on Pro.' },
      { aspect: 'Channels listed', other: 'Fin “answers across all channels”; Messenger live chat is listed; WhatsApp is “charged per message sent.”', truplexy: 'Website chat, WhatsApp, Messenger, Instagram, Telegram, Discord and email, plus Shopify, WooCommerce and WordPress. WhatsApp, Messenger and Instagram go through your own Meta app.' },
      { aspect: 'Human handoff and inbox', other: 'Fin “transfers to agents in inbox”; Essential lists a “shared inbox and ticketing system.”', truplexy: 'Hands over to your team with the whole conversation, in one inbox.' },
      { aspect: 'Free trial', other: '“14-day free trial,” “no credit card required.”', truplexy: '7-day free trial of Starter and Pro. A payment method is required to start, and nothing is charged during the trial.' },
    ],
    honest: [
      'Intercom’s trial is longer and doesn’t ask for a payment method. Truplexy’s is 7 days and does.',
      'Paying per outcome, and nothing when Fin can’t answer, can suit teams whose volume swings a lot. Truplexy’s flat plans suit teams who prefer a predictable monthly price.',
      'Intercom’s page describes a wider product around the helpdesk, with add-ons such as Copilot and Proactive Support. This page doesn’t compare them.',
    ],
    sources: [
      { label: 'Intercom pricing page', url: 'https://www.intercom.com/pricing' },
    ],
    checked: '2026-12-09',
    faq: [
      ['Does Truplexy charge per resolution?', 'No. Truplexy plans are flat monthly prices that include an allowance of AI replies, and they are priced per plan, not per seat. Team size limits are 10 members on Starter and 25 on Pro.'],
      ['Is Truplexy a replacement for Intercom’s helpdesk?', 'Truplexy has its own inbox, handoff, customer history and analytics. Which fits better depends on what you use today, so check the details against your own workflow.'],
    ],
    related: ['unified-inbox', 'human-handoff', 'knowledge-base'],
  },

  zendesk: {
    seoTitle: 'Truplexy vs Zendesk AI: Pricing and Channels | Truplexy',
    description:
      'Truplexy and Zendesk side by side: per-agent plans and automated resolutions against flat plans with an allowance of AI replies, from their own pages.',
    name: 'Zendesk',
    blurb: 'Per-agent plans with automated resolutions, against flat plans, from each product’s own pages.',
    heading: 'Truplexy vs Zendesk',
    lede: 'Zendesk prices per agent and counts automated resolutions. Truplexy prices a plan with an allowance of AI replies. Here is how they compare, using what each product states on its own pages.',
    otherLabel: 'Zendesk',
    honestHeading: 'Where Zendesk may suit you better',
    rows: [
      { aspect: 'Pricing model', other: 'Per agent a month, paid yearly: Support Team $19, Suite Team $55, Suite Professional $115. Monthly billing: $25, $69 and $149.', truplexy: 'Starter $29 a month ($23 a month billed yearly) and Pro $79 a month ($63 a month billed yearly). Priced per plan, not per seat.' },
      { aspect: 'How AI use is charged', other: '“Included automated resolutions”: Suite Team “5 ARs per agent/month” and Suite Professional “10 ARs per agent/month.” Beyond that, “committed automated resolutions” $1.50 and “pay-as-you-go resolutions” $2.00.', truplexy: 'Each plan includes a monthly allowance of AI replies: about 600 tickets on Starter and about 3,000 on Pro.' },
      { aspect: 'Channels listed', other: 'AI agents for messaging, “including web and in-app chat and social media,” for email and for voice.', truplexy: 'Website chat, WhatsApp, Messenger, Instagram, Telegram, Discord and email, plus Shopify, WooCommerce and WordPress. WhatsApp, Messenger and Instagram go through your own Meta app.' },
    ],
    honest: [
      'Zendesk lists AI agents for voice and a Contact Center add-on. Truplexy has no voice channel.',
      'Zendesk’s cost grows with the number of agents and with resolutions; Truplexy’s plan price doesn’t depend on seats. Which is cheaper depends on your team size and volume.',
      'Zendesk is a broad platform with many products beyond what this page compares.',
    ],
    sources: [
      { label: 'Zendesk pricing page', url: 'https://www.zendesk.com/pricing/' },
    ],
    checked: '2026-12-09',
    faq: [
      ['Is Truplexy cheaper than Zendesk?', 'It depends on your team size and volume. Zendesk charges per agent plus resolutions beyond an included number; Truplexy charges per plan with an allowance of AI replies. Compare both against your own numbers.'],
      ['Does Truplexy count seats?', 'No. Truplexy plans are priced per plan, not per seat. Team size limits are 10 members on Starter, 25 on Pro and 500 on Enterprise.'],
    ],
    related: ['unified-inbox', 'human-handoff', 'knowledge-base'],
  },
};

export const COMPARE_IDS = Object.keys(COMPARES) as CompareId[];
