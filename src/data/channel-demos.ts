/**
 * The sample conversations on the channel pages: two or three per live
 * channel, one for a channel that is still planned. ChannelDemo draws the
 * lines in the platform's own look, and lists `behind` beside them: what
 * Truplexy does at each point.
 *
 * Fictional store and cast (./demo.ts), real behaviour. Before adding a line,
 * check it against kb/ and API_REFERENCE.md:
 * - The built-in store tools only read. An order changes through the
 *   business's own custom tool, or a teammate, and the demo says which.
 * - Order lookups need the order number and the email on the order.
 * - Stock comes from the product catalog or a connected store.
 */
import type { OverviewId } from './channel-pages';

export interface DemoLine {
  /** customer / ai / agent are chat bubbles; event is a status line between them. */
  from: 'customer' | 'ai' | 'agent' | 'event';
  text: string;
  author?: string;
}

export interface Scenario {
  /** The tab, and the demo's heading: what this conversation shows. */
  tab: string;
  /** The customer's display name. */
  customer: string;
  /** The thread subject, for email and help desks. */
  subject?: string;
  /** The page the website chat sits on, as a URL path. */
  page?: string;
  /** Not available yet on this channel: shown with a "Coming soon" label. */
  soon?: true;
  /** The help desk's ticket number. */
  ticket?: string;
  lines: DemoLine[];
  /** What Truplexy does. `at` is the line it happens on, counted from 0. */
  behind: { at: number; title: string; text: string }[];
}

const c = (text: string): DemoLine => ({ from: 'customer', text });
const ai = (text: string, author?: string): DemoLine => ({ from: 'ai', text, author });
const event = (text: string): DemoLine => ({ from: 'event', text });
const agent = (author: string, text: string): DemoLine => ({ from: 'agent', author, text });

const ALEX = 'Alex · Sales';
const PRIYA = 'Priya · Billing';

export const SCENARIOS: Record<OverviewId, Scenario[]> = {
  web: [
    {
      tab: 'Answers a question',
      customer: 'Daniel Park',
      page: '/account/billing',
      lines: [
        c('When do invoices go out?'),
        ai('On the 1st of each month. Every invoice is also here under Account → Billing, as a PDF.'),
        c('Can my accountant get a copy too?'),
        ai('Yes. Add their address under Billing contacts and they’ll get each new invoice by email.'),
      ],
      behind: [
        { at: 0, title: 'Gives the visitor a session', text: 'It is signed on your server, so the chat is still there when they reload or come back.' },
        { at: 1, title: 'Answers from your knowledge base', text: 'The article “Invoices and receipts” covers both questions.' },
        { at: 3, title: 'Keeps the thread', text: 'It knows “a copy” means the invoice. Your team had nothing to do.' },
      ],
    },
    {
      tab: 'Hands over to a person',
      customer: 'Daniel Park',
      page: '/account/billing',
      lines: [
        c('I was charged twice for September.'),
        ai('Sorry about that. A refund needs a person, so I’m bringing in our billing team.'),
        event('Priya has joined and will reply here.'),
        agent(PRIYA, 'Hi Daniel, I can see the duplicate charge. I’ve started the refund. It’ll be on your card in 3–5 business days.'),
      ],
      behind: [
        { at: 1, title: 'Knows where to stop', text: 'A refund is your team’s decision, so it hands over.' },
        { at: 2, title: 'Opens a ticket', text: 'Priya takes over from Tickets with the whole chat to hand. The assistant goes quiet.' },
        { at: 3, title: 'Delivers the reply live', text: 'What Priya writes in Tickets appears in the same chat window.' },
      ],
    },
    {
      tab: 'Says when it doesn’t know',
      customer: 'Daniel Park',
      page: '/account/billing',
      lines: [
        c('Do you give discounts to charities?'),
        ai('I can’t find a charity discount in what I have, so I don’t want to guess. Would you like a person to check?'),
        c('Yes please.'),
        event('Passed to the team, with the conversation so far'),
      ],
      behind: [
        { at: 1, title: 'Finds no reliable answer', text: 'It says so, instead of making up a policy you would have to honour.' },
        { at: 1, title: 'Offers a person', text: 'The visitor decides whether to wait for one.' },
        { at: 3, title: 'Shows you the gap', text: 'The question is waiting in Tickets. Answer it once, then add it to your knowledge base.' },
      ],
    },
  ],

  telegram: [
    {
      tab: 'Answers in the chat',
      customer: 'Ryan Cooper',
      lines: [
        c('How long do I have to return a shirt?'),
        ai('30 days from delivery, unworn and with the tags on.'),
        c('And who pays for the postage?'),
        ai('We do. There’s a prepaid label in the box. Drop it at any post office.'),
      ],
      behind: [
        { at: 0, title: 'Recognises the sender', text: 'Ryan’s Telegram account is matched to an existing customer record.' },
        { at: 1, title: 'Answers from your knowledge base', text: 'Your returns article has the window and the conditions.' },
        { at: 3, title: 'Keeps one conversation', text: 'Your handler maps this chat to one Truplexy conversation, so the second question makes sense.' },
      ],
    },
    {
      tab: 'Uses your own tools',
      customer: 'Ryan Cooper',
      lines: [
        c('Can I swap my shirt for a Large? Order #4790.'),
        event('Exchange booked with the store’s own tool'),
        ai('Done. The courier brings the Large on Friday and collects the Medium at the same time.'),
        c('Perfect, thanks.'),
      ],
      behind: [
        { at: 0, title: 'Sees a job, not a question', text: 'The store added an “exchange” tool under Tools, so this is something the assistant can do.' },
        { at: 1, title: 'Calls the store’s API', text: 'A custom tool is an HTTP call your developer sets up. Without one, the request goes to your team.' },
        { at: 2, title: 'Reports what happened', text: 'The dates come from the tool’s answer.' },
      ],
    },
    {
      tab: 'Hands over to a person',
      customer: 'Ryan Cooper',
      lines: [
        c('My parcel arrived soaked. The shirt is ruined.'),
        ai('I’m sorry, that shouldn’t happen. I’m passing this to our team with your order.'),
        event('Handed to Priya, with the full history'),
        agent(PRIYA, 'Hi Ryan, a new shirt ships today. No need to send the old one back.'),
      ],
      behind: [
        { at: 1, title: 'Opens a ticket', text: 'It lands in Tickets with the conversation and the customer attached.' },
        { at: 2, title: 'Goes quiet', text: 'While Priya has the conversation, the assistant doesn’t reply.' },
        { at: 3, title: 'Sends a signed webhook', text: 'Your server receives Priya’s reply and posts it in the Telegram chat.' },
      ],
    },
  ],

  discord: [
    {
      tab: 'Answers first in a ticket',
      customer: 'Emma Rossi',
      lines: [
        event('emma.rossi opened a ticket'),
        c('Is the Atlas Jacket waterproof?'),
        ai('It’s water-resistant: fine in a shower, not in a downpour. The care guide lists a spray that helps.'),
        c('Good to know, thanks!'),
      ],
      behind: [
        { at: 0, title: 'Opens a private channel', text: 'Emma pressed “Open a ticket” in your server. Only the member and your team see it.' },
        { at: 1, title: 'Recognises the member', text: 'By Discord account, so earlier tickets are on the same customer record.' },
        { at: 2, title: 'Answers from your knowledge base', text: 'The bot replies first, so moderators don’t have to.' },
      ],
    },
    {
      tab: 'A teammate takes over',
      customer: 'Emma Rossi',
      lines: [
        event('emma.rossi opened a ticket'),
        c('The code from Saturday’s event doesn’t work.'),
        ai('I can’t see event codes, so I’m bringing in someone from the team.'),
        event('Alex took over this ticket'),
        agent(ALEX, 'Hi Emma, that code was missing a letter. Try LOOMNIGHT, it’s live now.'),
      ],
      behind: [
        { at: 2, title: 'Asks for a person', text: 'The ticket shows up in the dashboard with the conversation attached.' },
        { at: 3, title: 'Lets your team choose where', text: 'Alex can take over in Discord or from Tickets in the dashboard.' },
        { at: 4, title: 'Keeps both in step', text: 'A reply from the dashboard is posted in the ticket’s channel.' },
      ],
    },
  ],

  whatsapp: [
    {
      tab: 'Answers a question',
      customer: 'Lucas Martin',
      lines: [
        c('Hi, do you deliver to Chicago?'),
        ai('We do. Chicago takes 2–3 days, and you’ll get a tracking link when it ships.'),
        c('What if the size is wrong?'),
        ai('You have 30 days to return or exchange it, unworn and with the tags on.'),
      ],
      behind: [
        { at: 0, title: 'Recognises the number', text: 'Lucas is matched by phone number to any history you already have.' },
        { at: 1, title: 'Answers from your knowledge base', text: 'The shipping article has the delivery times.' },
        { at: 3, title: 'Stays available', text: 'It works the same at 3 AM. Nobody on your team had to be awake.' },
      ],
    },
    {
      tab: 'Passes a big order to sales',
      customer: 'Lucas Martin',
      lines: [
        c('Is there a discount on 20 jackets?'),
        ai('Bulk pricing is our team’s call, so I’ve passed it on. They start at 9 AM.'),
        event('Next morning · Alex has joined'),
        agent(ALEX, 'Morning Lucas! For 20 jackets we can do 15% off, in Chicago by Thursday. Shall I send the invoice?'),
      ],
      behind: [
        { at: 1, title: 'Knows what isn’t its call', text: 'Your knowledge base says bulk prices are quoted by sales.' },
        { at: 1, title: 'Opens a ticket', text: 'It waits in Tickets overnight with everything Lucas said.' },
        { at: 3, title: 'Replies on WhatsApp', text: 'Alex writes in Tickets, inside Meta’s 24-hour window. Lucas gets it in the same chat.' },
      ],
    },
  ],

  messenger: [
    {
      tab: 'Answers a question',
      customer: 'Lena Fischer',
      lines: [
        c('Hi from Berlin! Do you ship to Germany?'),
        ai('We do. Orders to Germany arrive in 7–10 business days, tracked all the way.'),
        c('Do I pay customs?'),
        ai('No. Duties are included in the price you see at checkout.'),
      ],
      behind: [
        { at: 0, title: 'Picks up the Page message', text: 'Meta passes it to Truplexy through your own Meta app.' },
        { at: 1, title: 'Answers from your knowledge base', text: 'The shipping article covers Germany and duties.' },
        { at: 3, title: 'Remembers Lena', text: 'By Messenger account, so the next conversation doesn’t start over.' },
      ],
    },
    {
      tab: 'Hands over to a person',
      customer: 'Lena Fischer',
      lines: [
        c('You sent me the wrong colour.'),
        ai('Sorry, Lena. I’m passing this to our team so they can put it right.'),
        event('Priya has joined'),
        agent(PRIYA, 'Hi Lena, the olive one ships today. Keep the other until it arrives.'),
      ],
      behind: [
        { at: 1, title: 'Opens a ticket', text: 'With the conversation and Lena’s record attached.' },
        { at: 2, title: 'Goes quiet', text: 'The assistant doesn’t talk over Priya.' },
        { at: 3, title: 'Replies in Messenger', text: 'Priya answers from Tickets, within 24 hours of Lena’s last message.' },
      ],
    },
  ],

  instagram: [
    {
      tab: 'Checks a product',
      customer: 'Mia Johnson',
      lines: [
        c('Is the Atlas Jacket back in Medium?'),
        ai('It is! $148, in stock in Black and Olive.'),
        c('How does it fit?'),
        ai('True to size. If you’re between two, most people go up for a sweater underneath.'),
      ],
      behind: [
        { at: 0, title: 'Reads the Direct message', text: 'It arrives through your professional account and the Page it is linked to.' },
        { at: 1, title: 'Searches your product catalog', text: 'Price and stock come from your catalog or connected store.' },
        { at: 3, title: 'Answers from your knowledge base', text: 'The sizing guide has the rest.' },
      ],
    },
    {
      tab: 'Asks a teammate',
      customer: 'Mia Johnson',
      lines: [
        c('Can you hold a Black Medium until tomorrow?'),
        ai('I can’t reserve stock myself, so I’ve asked the team.'),
        event('Alex has joined'),
        agent(ALEX, 'All yours, Mia. It’s set aside until 6 PM tomorrow.'),
      ],
      behind: [
        { at: 1, title: 'Is honest about its limits', text: 'It has no tool for reservations, so it doesn’t promise one.' },
        { at: 1, title: 'Opens a ticket', text: 'Alex sees the request and the whole conversation in Tickets.' },
        { at: 3, title: 'Replies in Direct', text: 'Alex answers from Tickets, within 24 hours of Mia’s last message.' },
      ],
    },
  ],

  email: [
    {
      tab: 'Answers in the thread',
      customer: 'Sarah Miller',
      subject: 'Exchanging a gift',
      lines: [
        c('Hi, I was given a linen shirt and it’s too small. I don’t have the receipt. Can I still exchange it?'),
        ai('Hi Sarah, yes. The order number on the packing slip is enough. Put the size you’d like on the slip and use the prepaid label.'),
        c('Is there a deadline?'),
        ai('30 days from the delivery date, so there’s no rush if it was a recent gift.'),
      ],
      behind: [
        { at: 0, title: 'Matches the sender', text: 'By email address, to the same Sarah who chats on your website.' },
        { at: 1, title: 'Answers from your knowledge base', text: 'The gifts and exchanges article has the steps.' },
        { at: 3, title: 'Stays in one thread', text: 'Your handler keeps one conversation per thread, however long it gets.' },
      ],
    },
    {
      tab: 'Uses your own tools',
      customer: 'Sarah Miller',
      subject: 'Order #4821',
      lines: [
        c('Hi, can I still change the delivery address? It’s 14 Elm Street now.'),
        event('Address updated with the store’s own tool'),
        ai('Hi Sarah, that’s done. #4821 hasn’t left yet and will now go to 14 Elm Street.'),
      ],
      behind: [
        { at: 0, title: 'Finds the right tool', text: 'The store added an “update address” tool under Tools.' },
        { at: 1, title: 'Calls the store’s API', text: 'A custom tool is an HTTP call your developer sets up. Without one, the request goes to your team.' },
        { at: 2, title: 'Emails the result', text: 'The reply goes out in the same thread.' },
      ],
    },
    {
      tab: 'Hands over to a person',
      customer: 'Sarah Miller',
      subject: 'Wrong amount on my invoice',
      lines: [
        c('My invoice says $128 but the shirt was $64.'),
        ai('Thanks for flagging this, Sarah. I’ve passed it to our billing team to check.'),
        event('Handed to Priya, with the full thread'),
        agent(PRIYA, 'Hi Sarah, you’re right, we billed it twice. I’ve refunded $64 and attached a new invoice.'),
      ],
      behind: [
        { at: 1, title: 'Opens a ticket', text: 'The whole thread and Sarah’s record are attached.' },
        { at: 2, title: 'Goes quiet', text: 'The assistant doesn’t answer while Priya has the conversation.' },
        { at: 3, title: 'Sends a signed webhook', text: 'Your server receives Priya’s reply and emails it to Sarah.' },
      ],
    },
  ],

  shopify: [
    {
      tab: 'Finds a product',
      customer: 'James Wong',
      page: '/products/atlas-jacket',
      lines: [
        c('Do you have a warm jacket under $150?'),
        event('Searched your products'),
        ai('The Atlas Jacket is $148 and in stock. It’s lined, and works down to about freezing with a sweater.'),
        c('That’s the one I’m looking at!'),
      ],
      behind: [
        { at: 1, title: 'Searches your store', text: 'Up to five active products, with price, stock and a link.' },
        { at: 2, title: 'Adds what your guides say', text: 'How warm it is comes from your knowledge base.' },
      ],
    },
    {
      tab: 'Hands over a change',
      customer: 'James Wong',
      page: '/products/atlas-jacket',
      lines: [
        c('Can you change the address on #4821?'),
        ai('I can’t change orders, so I’m passing this to the team now.'),
        event('Alex has joined and will reply here.'),
        agent(ALEX, 'Hi James, caught it in time. What’s the new address?'),
      ],
      behind: [
        { at: 1, title: 'Can’t touch the order', text: 'It never changes anything in your store.' },
        { at: 2, title: 'Opens a ticket', text: 'Alex sees the whole chat, order number included, in Tickets.' },
        { at: 3, title: 'Replies in the store chat', text: 'James doesn’t leave the page.' },
      ],
    },
    {
      tab: 'Looks up an order',
      soon: true,
      customer: 'James Wong',
      page: '/products/atlas-jacket',
      lines: [
        c('Where is order #4821?'),
        event('Looked up order #4821'),
        ai('It left the warehouse this morning and should reach you on Thursday. Want the tracking link?'),
        c('Yes please.'),
      ],
      behind: [
        { at: 0, title: 'Knows who is asking', text: 'James is signed in to the store.' },
        { at: 1, title: 'Checks Shopify', text: 'The order number and email have to match, so nobody reads another customer’s order by guessing.' },
        { at: 2, title: 'Answers with live data', text: 'Fulfillment status and tracking come from the order itself.' },
      ],
    },
  ],

  woocommerce: [
    {
      tab: 'Looks up an order',
      customer: 'Olivia Brown',
      page: '/shop/linen-shirt',
      lines: [
        c('Has my order shipped yet?'),
        ai('I can check. What’s the order number, and the email you ordered with?'),
        c('#4821, olivia@example.com'),
        event('Looked up order #4821'),
        ai('Not yet. It’s packed and leaves the warehouse today.'),
      ],
      behind: [
        { at: 1, title: 'Asks for both details', text: 'An order is only shown when the email matches its billing email.' },
        { at: 3, title: 'Checks WooCommerce', text: 'With the read-only access you approved for the store.' },
        { at: 4, title: 'Answers with live data', text: 'Status, items and total come from the order itself.' },
      ],
    },
    {
      tab: 'Finds a product',
      customer: 'Olivia Brown',
      page: '/shop/linen-shirt',
      lines: [
        c('Is this shirt in stock?'),
        event('Searched your products'),
        ai('Yes, the Linen Shirt is $64 and in stock.'),
        c('Does it shrink?'),
        ai('Not if you wash it cold and hang it to dry.'),
      ],
      behind: [
        { at: 1, title: 'Searches your store', text: 'Published products, with price, availability and a link.' },
        { at: 4, title: 'Answers from your knowledge base', text: 'Care advice comes from the articles you added.' },
      ],
    },
    {
      tab: 'Hands over to a person',
      customer: 'Olivia Brown',
      page: '/shop/linen-shirt',
      lines: [
        c('Can I cancel #4821?'),
        ai('I can’t cancel orders myself. I’m passing this to the team so they can.'),
        event('Priya has joined and will reply here.'),
        agent(PRIYA, 'Hi Olivia, it’s cancelled. The refund takes 3–5 business days.'),
      ],
      behind: [
        { at: 1, title: 'Can’t touch the order', text: 'The built-in WooCommerce tools only read.' },
        { at: 2, title: 'Opens a ticket', text: 'Priya sees the chat and the customer in Tickets.' },
        { at: 3, title: 'Delivers the reply live', text: 'It appears in the same chat window.' },
      ],
    },
  ],

  wordpress: [
    {
      tab: 'Answers a question',
      customer: 'Mateo García',
      page: '/journal/caring-for-linen',
      lines: [
        c('Can I tumble dry the linen shirts?'),
        ai('Better not. Hang them to dry, and iron while they’re still a little damp.'),
        c('What about the washing itself?'),
        ai('Cold water, gentle cycle. Linen softens with every wash, so skip the fabric softener.'),
      ],
      behind: [
        { at: 0, title: 'Opens from the plugin', text: 'The chat button is on every page. There is no theme to edit.' },
        { at: 1, title: 'Answers from your knowledge base', text: 'Add your posts as knowledge and it answers from them.' },
        { at: 3, title: 'Keeps your key private', text: 'Messages go through your own WordPress site, which holds the chat key.' },
      ],
    },
    {
      tab: 'Hands over to a person',
      customer: 'Mateo García',
      page: '/journal/caring-for-linen',
      lines: [
        c('Could you write a guide for our hotel’s linen?'),
        ai('That’s one for the team. I’m passing it on now.'),
        event('Alex has joined and will reply here.'),
        agent(ALEX, 'Hi Mateo, happy to. How many rooms do you have?'),
      ],
      behind: [
        { at: 1, title: 'Opens a ticket', text: 'Alex gets the whole chat in Tickets.' },
        { at: 2, title: 'Tells the visitor', text: 'Mateo sees that a person has joined.' },
        { at: 3, title: 'Delivers the reply live', text: 'It appears in the same chat window, with no webhook to set up.' },
      ],
    },
  ],

  // Planned channels: one conversation each, and `behind` describes the plan.
  hubspot: [
    {
      tab: 'The plan for HubSpot',
      customer: 'James Wong',
      subject: 'Moving my renewal date',
      lines: [
        c('When does my plan renew, and can I move the date?'),
        ai('Plans renew on the day you signed up. Moving the date is something our team does, so I’ve left this with them.'),
        event('Assigned to Priya · Billing'),
      ],
      behind: [
        { at: 0, title: 'A message reaches your inbox', text: 'Your customer writes as they do today. Nothing changes for them.' },
        { at: 1, title: 'Truplexy answers first', text: 'From your knowledge base, in the same HubSpot thread.' },
        { at: 2, title: 'Your team steps in', text: 'The thread is left to a teammate when a person should help.' },
      ],
    },
  ],
  zendesk: [
    {
      tab: 'The plan for Zendesk',
      customer: 'Sarah Miller',
      ticket: '#3107',
      subject: 'Discount code not working',
      lines: [
        c('My discount code SPRING10 isn’t working at checkout.'),
        ai('Thanks for writing in! SPRING10 ended on Sunday, but WELCOME5 still gives you 5% off. Our team can look at matching the spring discount if you’d like.', 'Loom & Lane Support'),
        c('Yes please, I started the order last week.'),
        event('Assigned to Priya · Billing'),
      ],
      behind: [
        { at: 0, title: 'A customer opens a ticket', text: 'By email, form or widget, as they do today in Zendesk.' },
        { at: 1, title: 'Truplexy replies first', text: 'A public reply from your knowledge base, from the agent account you choose.' },
        { at: 3, title: 'Your team takes it from there', text: 'Anything the assistant couldn’t solve is left on the ticket for them.' },
      ],
    },
  ],
  slack: [
    {
      tab: 'The plan for Slack',
      customer: 'Lucas Martin',
      lines: [
        ai('Escalated from WhatsApp · Lucas Martin\nBulk discount on 20 jackets, delivered to Chicago', 'Truplexy'),
        agent(ALEX, 'For 20 jackets we can do 15% off, delivered by Thursday. Shall I send the invoice?'),
        event('Delivered to Lucas on WhatsApp'),
      ],
      behind: [
        { at: 0, title: 'Your team sees it', text: 'A conversation that needs a person is posted in your support channel.' },
        { at: 1, title: 'A teammate answers', text: 'In the thread, without leaving Slack.' },
        { at: 2, title: 'The customer gets the reply', text: 'On the channel they wrote from. It is recorded on the ticket too.' },
      ],
    },
  ],
  teams: [
    {
      tab: 'The plan for Teams',
      customer: 'Daniel Park',
      lines: [
        ai('Escalated from Website chat · Daniel Park\nCharged twice for September', 'Truplexy'),
        agent(PRIYA, 'Hi Daniel, I can see the duplicate charge. I’ve started your refund.'),
        event('Delivered to Daniel in the website chat'),
      ],
      behind: [
        { at: 0, title: 'Your team sees it', text: 'A conversation that needs a person is posted as a card in your support channel.' },
        { at: 1, title: 'A teammate answers', text: 'In the card’s thread, without leaving Teams.' },
        { at: 2, title: 'The customer gets the reply', text: 'On the channel they wrote from. It is recorded on the ticket too.' },
      ],
    },
  ],
};
