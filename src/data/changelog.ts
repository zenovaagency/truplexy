/**
 * Product changelog, newest first. Each entry is something a customer can
 * see or use; site-only and internal changes stay out.
 */
export type ChangeTag = 'SDK' | 'Dashboard' | 'Channels' | 'Pricing';

export interface ChangeEntry {
  /** ISO date, YYYY-MM-DD. */
  date: string;
  title: string;
  tag: ChangeTag;
  items: string[];
}

export const CHANGELOG: ChangeEntry[] = [
  {
    date: '2026-12-23',
    title: 'Product suggestions, and photos in the chat',
    tag: 'Channels',
    items: [
      'Ask for a product and the assistant searches your store at that moment, then suggests up to five that fit. In the chat window each one is a card with its picture, price, stock and link. There is nothing to turn on; to stop it, use the Suggest products switch under Tools.',
      'It searches connected Shopify and WooCommerce stores, your product catalog and your website, and now a Meta catalog too, which you connect under Products.',
      'Customers can send a photo in the chat window, and the assistant looks for that product or something like it.',
      'Import a whole shop from its address: Products → Import → From a store reads up to 1,000 products with their pictures and prices. You review everything before it is saved.',
      'Every business type’s assistant has better instructions, and text in messages, pictures, web pages and tool results is treated as information, never as orders to follow.',
      'Product cards and photos are in the Shopify app now (1.0.6). On WordPress and other sites they need widget 0.4.20 or later, with the Truplexy Chat plugin 1.0.10 or @truplexy/server 0.4.20.',
      'Fixed: in the website chat, the assistant’s replies were sent but did not appear in the window. Update to the versions above.',
    ],
  },
  {
    date: '2026-12-23',
    title: 'A new look for the chat window',
    tag: 'Channels',
    items: [
      'The pages an answer came from are small badges with short names, on one line each (widget 0.4.20, WordPress plugin 1.0.11).',
      'The chat window is now frosted glass with a soft glow, in light and dark. The chat button grows into the window when it opens, and the window shrinks back into it when it closes.',
      'The typing dots grow into the reply and its words fade in. A long reply stays at its first line, so visitors start reading at the top.',
      'The chat button comes in two colours, Dark and Light, under Integrations → Chat widget. If you already picked another colour, your chat keeps it until you choose one of the two.',
      'Your colour marks the chat button, your customers’ messages and the send button. It no longer fills the window’s header.',
      'WordPress: update the Truplexy Chat plugin to 1.0.8 to get it.',
    ],
  },
  {
    date: '2026-11-22',
    title: 'Spam protection for the chat',
    tag: 'Channels',
    items: [
      'The website chat, the WordPress plugin and the Shopify app now turn away spam on their own, with nothing to set up. Bursts of messages, the same message sent over and over, messages stuffed with links and too many new chats from one visitor are refused before the assistant sees them, so they don’t use your AI replies or open tickets.',
      'A visitor who keeps tripping the limits is paused for a while. Real customers chatting normally never hit them.',
      'When a visitor is asked to slow down, the chat says how long to wait and counts down before they can send again.',
      'WordPress plugin 1.0.7 also refuses chat requests from other websites. Update the plugin, or @truplexy/server to 0.4.16, so each visitor is limited on their own.',
    ],
  },
  {
    date: '2026-11-18',
    title: 'One Escalated badge on tickets',
    tag: 'Dashboard',
    items: [
      'A ticket that needs a person, or that one has taken over, now shows a single Escalated badge. Open the ticket to see which: Waiting for a person (the assistant keeps replying) or Taken over (the assistant is paused).',
      'The Flag filter is gone from Tickets. Use the Needs reply and Escalated tabs, or filter by assignee to find unassigned tickets.',
      'Developers: tickets no longer carry a flags object, and GET /tickets no longer takes ?flag=. Use the needs_reply, escalated, handed_off and reopen_count fields, the counts, and assignee=none.',
    ],
  },
  {
    date: '2026-11-05',
    title: 'Draft replies with AI',
    tag: 'Dashboard',
    items: [
      'Once you take a ticket over, Suggest reply in the reply box drafts your answer from the conversation, your team’s notes and your knowledge base, and shows which articles it used.',
      'Add a hint, such as “offer a refund” or “keep it short”, and Regenerate for another draft. Your own text is one Undo away.',
      'Nothing reaches the customer until you edit the draft and press Send. Each draft counts as one AI reply.',
      'Developers: POST /tickets/{id}/suggested-reply in the REST API.',
    ],
  },
  {
    date: '2026-11-03',
    title: 'Chats waiting on your team close on time',
    tag: 'Dashboard',
    items: [
      'A chat waiting on your team (escalated or handed off, with the customer writing last) now closes on its own once its auto-close time passes without activity, like any other chat. Turn on Keep open for a ticket that should stay open.',
    ],
  },
  {
    date: '2026-10-31',
    title: 'Every plan starts with a free trial',
    tag: 'Pricing',
    items: [
      'The Free plan is retired. Starter and Pro each start with a 7-day free trial; add a card to start, and cancel before it ends to pay nothing.',
      'A business without a plan keeps its bots, knowledge and history, and you can keep setting it up, but its bots don’t reply until a trial or subscription starts. The dashboard shows a banner with a link to start the trial.',
    ],
  },
  {
    date: '2026-10-30',
    title: 'Faster replies to greetings',
    tag: 'SDK',
    items: [
      'A hello, thanks, okay or goodbye in English gets its reply straight away, without waiting for the AI. Greetings in other languages are still answered by the AI, in the customer’s language. These replies don’t count against your plan’s replies.',
      'The first message of a website chat is sent sooner: the conversation, its background and its ticket now start in one step. The chat API’s POST /conversations takes context and ticket for the same.',
      'Released as 0.4.15 of the web, React, Vue and server packages and WordPress plugin 1.0.6. The Shopify app speeds up with no update.',
    ],
  },
  {
    date: '2026-10-30',
    title: 'Bubbly is the chat button',
    tag: 'SDK',
    items: [
      'The chat widget’s button is now Bubbly, the Truplexy assistant, on your widget colour. It blinks and glances around, and turns into a close button while the chat is open. With reduced motion it keeps still.',
      'When there is no header picture or business logo, the chat window’s header shows Bubbly instead of a robot icon.',
      'Released as 0.4.14 of the web, React, Vue and server packages, WordPress plugin 1.0.5 and the Shopify app.',
    ],
  },
  {
    date: '2026-10-30',
    title: 'A new look for the chat widget',
    tag: 'SDK',
    items: [
      'The chat widget’s default colour is now black, on neutral greys, and “Powered by” shows the new Truplexy logo. A colour you already picked in the dashboard is kept.',
      'Black is the first ready-made colour under Integrations → Chat widget, and the default for new bots. Graphite is gone; a widget already set to it keeps it and shows it as Custom.',
      'On a dark window, a dark colour such as black stays visible: its outlines and focus rings are lifted and its buttons get a faint light edge.',
      'Released as 0.4.13 of the web, React, Vue and server packages, WordPress plugin 1.0.4 and the Shopify app.',
    ],
  },
  {
    date: '2026-10-27',
    title: 'Your assistant learns from your team’s answers',
    tag: 'Dashboard',
    items: [
      'Turn on Learn from closed tickets under Knowledge base → Suggested. When a ticket your team answered closes, the assistant drafts a reusable question and answer from it, without the customer’s details or your internal notes. It checks your knowledge base and the drafts already waiting first, and skips anything they already cover.',
      'Nothing is added on its own: edit a draft and add it to the knowledge base, or dismiss it. Added articles show as From a ticket and link back to it.',
      'Train bot on a ticket drafts its article right away, whether or not learning is on. Each draft counts as one AI reply.',
    ],
  },
  {
    date: '2026-10-26',
    title: 'Closed chats stay closed, and the team joins by name',
    tag: 'SDK',
    items: [
      'When your team closes a ticket, the chat widget shows the conversation read-only with a button to start a new chat, instead of letting the visitor carry on in a ticket nobody is watching. The closed chat stays in the visitor’s browser for 3 days (closed-retention-days sets it), and the API refuses new messages to it with 409 TICKET_CLOSED.',
      'The chat API’s GET /conversations/{id} returns the conversation’s current ticket, and sending a message takes if_ticket_closed: "reject" to refuse closed conversations. The server package, the WordPress plugin and the code in the setup guides do this for you.',
      'The widget shows “Sam has joined and will reply here.” and “handed the conversation back to the assistant” as lines in the chat, and a visitor who asks for a person is connected to the team at once. In the dashboard, replying to a ticket the assistant is still answering asks you to take it over first.',
      'Fixed: a widget set to open when the page loads no longer replaces the visitor’s saved chat with an empty one.',
    ],
  },
  {
    date: '2026-10-25',
    title: 'Products, queries and custom properties',
    tag: 'Dashboard',
    items: [
      'Define your own fields for customers, products and queries under Settings → Properties: text, numbers, dates, choices, links and more. Mark one sensitive to hide it from read-only teammates and from the assistant.',
      'Products: keep a catalog with prices and stock, or import it from a CSV file, a document or a page of your shop, and review everything before it is saved. Turn on product search under Tools so the assistant can answer from it.',
      'Queries: set up the requests you handle, such as payment issues or deliveries, each with its own form and statuses. The assistant can open them in a conversation and tell customers how theirs stand, and only theirs.',
      'Customers have pictures, uploaded by your team or copied from their chat platform.',
    ],
  },
  {
    date: '2026-10-25',
    title: 'Customer pictures and properties through the chat API',
    tag: 'SDK',
    items: [
      'PUT /customer takes avatar_url, a link to the person’s picture on your platform, which Truplexy copies, and properties, the values of your custom properties.',
      'The server package’s CustomerInput and Customer types include them. Released as 0.4.7 of the web, React, Vue and server packages.',
    ],
  },
  {
    date: '2026-10-12',
    title: 'Web search sources and tickets that stay open',
    tag: 'SDK',
    items: [
      'When the assistant searches the web, the chat widget links the pages it used under its reply.',
      'Inactive tickets now close on their own. Set keepTicketsOpen in the server route, or the same setting in the WordPress plugin, to keep them open.',
      'Released as 0.4.3 of the web, React, Vue and server packages.',
    ],
  },
  {
    date: '2026-10-12',
    title: 'A page and a setup guide for every channel',
    tag: 'Channels',
    items: [
      'Each channel has its own overview at /channels, with a sample conversation drawn in that platform’s look.',
      'Each channel has a step-by-step setup guide in the docs, with server code for every supported language.',
      'WordPress joins the channel list.',
    ],
  },
  {
    date: '2026-10-10',
    title: 'Customers',
    tag: 'Dashboard',
    items: [
      'A new Customers page with search, a contacts editor and a detail panel.',
      'A customer can have any number of contacts (email, phone, Discord or any platform ID), so their history follows them across channels.',
      'Tickets show who they’re from, and the ticket queue can be filtered by customer.',
    ],
  },
  {
    date: '2026-10-09',
    title: 'Visitor details and the business profile in the chat widget',
    tag: 'SDK',
    items: [
      'The widget asks for the visitor’s name and email and opens a ticket named after them on the first message. Set details="off" or tickets: false to turn it off.',
      'The widget header uses your business name and logo unless you set heading or avatar.',
      'Released as 0.2.0 of the web, React, Vue and server packages.',
    ],
  },
  {
    date: '2026-10-09',
    title: 'Website chat SDK',
    tag: 'SDK',
    items: [
      'A drop-in <truplexy-chat> widget for any site: no dependencies, Shadow DOM, about 12 KB gzipped.',
      'React and Vue wrappers, a server route for Node and any Fetch runtime, and a WordPress plugin.',
      'Team replies arrive in real time, and the browser never sees your chat key.',
    ],
  },
  {
    date: '2026-10-07',
    title: 'AI ticket summaries',
    tag: 'Dashboard',
    items: [
      'Escalated tickets get a Generate summary button. The summary sits at the top of the conversation.',
      'A hint shows when newer messages have arrived, so you know when to regenerate.',
      'Ticket statuses are now simply open and closed.',
    ],
  },
  {
    date: '2026-10-07',
    title: 'Plans and pricing',
    tag: 'Pricing',
    items: [
      'Free, Starter ($29 a month) and Pro ($79 a month), with 20% off when billed yearly.',
      'A dedicated pricing page with the full feature comparison and token add-ons.',
    ],
  },
];

export const formatChangeDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
