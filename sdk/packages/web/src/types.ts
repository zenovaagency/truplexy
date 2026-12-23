/** How the assistant handled a message (see the Truplexy chat API). */
export type ReplyStatus = 'answered' | 'clarification_required' | 'no_answer' | 'handoff_offered' | 'handoff' | 'escalated' | 'context';

export interface Source {
  /** Web results have kind "web" and a url instead of a document. */
  kind?: 'document' | 'web';
  document_id?: string;
  title: string;
  section?: string;
  url?: string;
  score?: number;
}

/** A product the assistant suggested, read from the store as it answered. What the store doesn't state is left out. */
export interface Product {
  name: string;
  description?: string;
  /** A decimal such as "19.90": the lowest when variants differ, with `price_max` the highest. */
  price?: string;
  price_max?: string;
  /** ISO 4217, such as "USD". */
  currency?: string;
  in_stock?: boolean;
  url?: string;
  image_url?: string;
  sku?: string;
  /** Where it was found: catalog, shopify, woocommerce, meta or website. */
  source?: string;
}

/** A photo the visitor sent. The link is signed for about an hour, or a data: URL until the conversation is next synced. */
export interface Picture {
  url: string;
  width?: number;
  height?: number;
}

export interface ChatMessage {
  /** The server's `msg_…` ID, or a local ID until the conversation is next synced. */
  id: string;
  /** `user` is the visitor; `assistant` is the AI or, with `agent` set, a person on the team. */
  role: 'user' | 'assistant';
  content: string;
  /** The team member who wrote it, for a person's reply. */
  agent?: string;
  /** A notice that the conversation changed hands ("Sam has joined and will reply here."): shown as a line, not a bubble, and never counted as unread. */
  notice?: boolean;
  createdAt: string;
  /** Cited documents and web pages, for an answered reply. */
  sources?: Source[];
  /** Products suggested with the reply (at most 5). */
  products?: Product[];
  /** Photos sent with a visitor message. Not kept in localStorage: the server sends them again. */
  pictures?: Picture[];
  /** A visitor message on its way. */
  pending?: boolean;
  /** A visitor message that failed to send; `retry(id)` sends it again. */
  error?: ChatError;
}

export interface ChatError {
  code: string;
  message: string;
  requestId?: string;
  /** Seconds the server asked to wait before sending again (`RATE_LIMITED`). */
  retryAfter?: number;
}

/** Image input: the limits, as `GET /profile` reports them. Absent from an API that predates the feature: treat that as off. */
export interface AttachmentConfig {
  /** false: don't offer an attach button. */
  enabled: boolean;
  max_bytes?: number;
  max_per_message?: number;
  content_types?: string[];
}

/**
 * How the business set the chat window to look in the Truplexy dashboard (Integrations, Chat widget). The window
 * applies it beneath its own attributes: an attribute you set on the element always wins. Texts the business left
 * empty are left out.
 */
export interface WidgetLook {
  heading?: string;
  subtitle?: string;
  greeting?: string;
  placeholder?: string;
  /** #rrggbb. */
  accent?: string;
  theme?: 'light' | 'dark' | 'auto';
  position?: 'right' | 'left';
  show_sources?: boolean;
  details?: 'ask' | 'off';
  /** Questions a visitor can tap to send before their first message (up to 4). */
  suggestions?: string[];
  /** The header picture the business uploaded, already cut to a square. */
  picture_url?: string;
}

/** The business and bot behind the chat key, as your server route's `profile` action returns it. Any field can be missing. */
export interface ChatProfile {
  business?: { name?: string; logo_url?: string };
  bot?: { id?: string; name?: string; avatar_url?: string };
  /** The chat window's look from the dashboard. Your route has to pass it on from the API's profile. */
  widget?: WidgetLook;
  /** Image input. The photo button shows only when your route passes on `enabled: true` from the API's profile. */
  attachments?: AttachmentConfig;
}

/** Who is chatting. Asked once, kept in the visitor's browser. */
export interface Customer {
  name: string;
  email: string;
}

/** The ticket opened for the visitor's conversation. */
export interface TicketRef {
  id: string;
  subject?: string;
  /** `closed` once the team has closed it: the chat is then read-only. */
  status?: string;
  /** When it was closed (ISO time), from your server or else when this browser first saw it. The chat is kept for a few days after. */
  closedAt?: string;
}

export interface ChatState {
  /** The visitor's name and email, once given. Saved in the browser. */
  customer: Customer | null;
  /** The ticket opened for this conversation, kept with the session in the browser. */
  ticket: TicketRef | null;
  /** The ticket was closed: show the conversation read-only and offer `reset()` to start a new one. `send()` does nothing. */
  closed: boolean;
  /** The first message is waiting for the visitor's name and email: call `setCustomer()`, then `send()` again. */
  needsDetails: boolean;
  /** The business's name and logo and the bot's name and picture; null until loaded, or when the server can't provide them. */
  profile: ChatProfile | null;
  messages: ChatMessage[];
  /** Waiting for the assistant's reply. */
  sending: boolean;
  /** The last reply offered a person: show a "Talk to a person" button. */
  offerHandoff: boolean;
  /** The conversation was flagged for the team; the AI keeps replying. */
  handoff: boolean;
  /** A person has taken the conversation over; the AI is silent. */
  escalated: boolean;
  /** Assistant and team messages since the visitor last looked. */
  unread: number;
  /** The last failure that wasn't tied to one message. */
  error: ChatError | null;
  /** True once stored history is loaded (and, with a session, synced). */
  ready: boolean;
  /** Until this time (ms since 1970) `send()` does nothing, because the server asked to wait; 0 when it didn't. */
  waitUntil: number;
}

/** How the client reaches your server route. The default posts JSON to `endpoint`. */
export interface Transport {
  request<T = any>(action: 'message' | 'history' | 'handoff' | 'live' | 'profile', body: Record<string, unknown>): Promise<T>;
  /** Push updates without realtime or polling (used by demo mode). */
  listen?(onChange: () => void): () => void;
}

/** Wire format of a conversation, as your server route returns it. */
export interface WireConversation {
  status: string;
  escalated: boolean;
  /** The conversation's current ticket. Routes that predate closed tickets leave it out. */
  ticket?: { id: string; status?: string; closed_at?: string };
  messages: { id: string; role: 'user' | 'assistant'; content: string; author?: string; agent?: string; created_at: string; products?: Product[]; pictures?: Picture[] }[];
}

export interface WireReply {
  session: string;
  message?: { id?: string; created_at?: string };
  /** The text, or the message the chat API answers when a route passes it on unchanged. */
  reply: string | { content: string } | null;
  status: ReplyStatus;
  sources?: Source[];
  products?: Product[];
  ticket?: TicketRef;
}

export interface WireLive {
  url?: string;
  publishable_key?: string;
  conversation_topic?: string;
}
