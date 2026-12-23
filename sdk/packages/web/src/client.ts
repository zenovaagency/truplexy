import { listenRealtime } from './realtime';
import { localStore, type Saved, type SessionStore } from './store';
import { DEFAULT_ENDPOINT, fetchTransport, TruplexyRequestError, type FetchTransportOptions } from './transport';
import type { ChatError, ChatMessage, ChatProfile, ChatState, Customer, ReplyStatus, TicketRef, Transport, WireConversation, WireLive, WireReply } from './types';

export interface ClientOptions extends FetchTransportOptions {
  /** Replaces the default fetch transport, e.g. to call your server another way. */
  transport?: Transport;
  /** Where the session and recent messages are kept. Default localStorage; `false` keeps them in memory only. */
  store?: SessionStore | false;
  /** The localStorage key. Default `truplexy:<endpoint>`. */
  storageKey?: string;
  /** Listen for team replies (realtime, else polling). Default true. */
  live?: boolean;
  /** `ask` (default) wants the visitor's name and email before the first message; `off` skips it. */
  details?: 'ask' | 'off';
  /** How many days a conversation whose ticket was closed stays in the browser, read-only. Default 3. */
  closedRetentionDays?: number;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAY = 86_400_000;
const CLOSED_RETENTION_DAYS = 3;

/** The cleaned-up details, or null when the name or email isn't usable (name up to 120 characters). */
export function checkCustomer(name: string, email: string): Customer | null {
  const n = name.trim();
  const e = email.trim();
  return n && n.length <= 120 && e.length <= 254 && EMAIL.test(e) ? { name: n, email: e } : null;
}

export interface ClientEvents {
  /** New assistant or team messages arrived. */
  message: ChatMessage[];
  /** How the assistant handled the visitor's last message. */
  status: ReplyStatus;
  error: ChatError;
}

const CONTEXT_PREFIX = '[Context only';

const initialState = (): ChatState => ({
  profile: null,
  customer: null,
  ticket: null,
  closed: false,
  needsDetails: false,
  messages: [],
  sending: false,
  offerHandoff: false,
  handoff: false,
  escalated: false,
  unread: 0,
  error: null,
  ready: false,
  waitUntil: 0,
});

const toError = (e: unknown): ChatError =>
  e instanceof TruplexyRequestError
    ? { code: e.code, message: e.message, ...(e.requestId && { requestId: e.requestId }), ...(e.retryAfter && { retryAfter: e.retryAfter }) }
    : { code: 'UNKNOWN', message: 'Something went wrong. Please try again.' };

/** Replies from the assistant or the team; a notice is not one. */
const isReply = (m: ChatMessage) => m.role === 'assistant' && !m.notice;
const assistantCount = (messages: ChatMessage[]) => messages.reduce((n, m) => n + (isReply(m) ? 1 : 0), 0);

/**
 * The headless chat: session, messages, sending, handoff and live team
 * replies. `<truplexy-chat>` is built on it; use it directly for your own UI.
 *
 * ```ts
 * const chat = new TruplexyClient({ endpoint: "/api/truplexy" });
 * chat.subscribe((state) => render(state.messages));
 * await chat.start();
 * await chat.send("Where is my order?");
 * ```
 */
export class TruplexyClient {
  private state = initialState();
  private readonly listeners = new Set<(state: ChatState) => void>();
  private readonly handlers: Partial<Record<keyof ClientEvents, Set<(payload: never) => void>>> = {};
  private readonly transport: Transport;
  private readonly store: SessionStore;
  private readonly live: boolean;
  private askDetails: boolean;
  private readonly retention: number;
  private session: string | null = null;
  private seen = 0;
  private open = false;
  private started?: Promise<void>;
  /** The saved chat has been read. Until then nothing is written, or an early update would replace it with an empty one. */
  private loaded = false;
  private destroyed = false;
  private seq = 0;
  private syncing?: Promise<void>;
  private syncAgain = false;
  private stopLive?: () => void;
  private liveConnected = false;
  private liveAttempts = 0;
  private timers: { poll?: ReturnType<typeof setTimeout>; retry?: ReturnType<typeof setTimeout>; debounce?: ReturnType<typeof setTimeout> } = {};

  constructor(options: ClientOptions = {}) {
    this.transport = options.transport ?? fetchTransport(options);
    const key = options.storageKey ?? `truplexy:${options.endpoint || DEFAULT_ENDPOINT}`;
    this.store = options.store === false ? localStoreInMemory() : (options.store ?? localStore(key));
    this.live = options.live !== false;
    this.askDetails = options.details !== 'off';
    const days = options.closedRetentionDays;
    this.retention = (typeof days === 'number' && days >= 0 && Number.isFinite(days) ? days : CLOSED_RETENTION_DAYS) * DAY;
  }

  getState(): ChatState {
    return this.state;
  }

  /** Calls `listener` on every change. Returns an unsubscribe function. */
  subscribe(listener: (state: ChatState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  on<K extends keyof ClientEvents>(type: K, handler: (payload: ClientEvents[K]) => void): () => void {
    const set = (this.handlers[type] ??= new Set());
    set.add(handler as (payload: never) => void);
    return () => set.delete(handler as (payload: never) => void);
  }

  /** Loads the saved conversation, syncs it and starts listening. Safe to call more than once. */
  start(): Promise<void> {
    this.started ??= (async () => {
      let saved = this.store.load();
      // A closed conversation is kept for a few days, then forgotten (the visitor stays known).
      if (this.pastRetention(saved.ticket)) saved = { session: null, messages: [], seen: 0, customer: saved.customer, ticket: null };
      this.session = saved.session;
      this.seen = saved.seen;
      this.loaded = true;
      this.update({ messages: saved.messages.filter((m) => !m.pending), customer: saved.customer ?? null, ticket: saved.ticket ?? null, closed: saved.ticket?.status === 'closed' });
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onVisibility);
      void this.loadProfile();
      if (this.session) {
        await this.sync();
        this.connectLive();
      }
      this.update({ ready: true });
    })();
    return this.started;
  }

  /** Whether a new conversation asks for the visitor's name and email first. */
  setDetails(mode: 'ask' | 'off'): void {
    this.askDetails = mode !== 'off';
  }

  /** Reads the business and bot name and picture from your server. Failing is fine: the widget keeps its defaults. */
  private async loadProfile(): Promise<void> {
    try {
      const profile = await this.transport.request<ChatProfile>('profile', {});
      if (!this.destroyed && profile && typeof profile === 'object' && (profile.business || profile.bot)) this.update({ profile });
    } catch {
      // Older server route, or the API is unreachable: no profile.
    }
  }

  /**
   * Sends a visitor message. Resolves when the reply (if any) is in. `photo` is a JPEG, PNG or WebP data URL (see
   * `shrinkPhoto()`), for a bot whose profile says `attachments.enabled`; with one, `text` may be empty.
   */
  async send(text: string, photo?: string): Promise<void> {
    // Reading the saved chat is the first step of start(), so this continues the saved conversation.
    if (!this.started) void this.start();
    const content = text.trim().slice(0, 4000);
    // A closed conversation can't be continued: reset() starts a new one.
    if ((!content && !photo) || this.state.sending || this.state.closed || Date.now() < this.state.waitUntil) return;
    // A new conversation needs to know who is writing. Hold the message until the visitor says.
    if (this.askDetails && !this.state.customer && !this.session) {
      this.update({ needsDetails: true });
      return;
    }
    const local: ChatMessage = { id: `local_${++this.seq}`, role: 'user', content, createdAt: new Date().toISOString(), pending: true, ...(photo && { pictures: [{ url: photo }] }) };
    this.update({ messages: [...this.state.messages, local], offerHandoff: false, error: null });
    await this.deliver(local);
  }

  /** Saves the visitor's name and email in the browser. Returns false when they aren't usable. */
  setCustomer(name: string, email: string): boolean {
    const customer = checkCustomer(name, email);
    if (!customer) return false;
    this.update({ customer, needsDetails: false });
    return true;
  }

  /** Withdraws the request for details (the visitor changed their mind). */
  cancelDetails(): void {
    if (this.state.needsDetails) this.update({ needsDetails: false });
  }

  /** Sends a failed message again. */
  async retry(id: string): Promise<void> {
    const failed = this.state.messages.find((m) => m.id === id && m.error);
    if (!failed || this.state.sending || this.state.closed || Date.now() < this.state.waitUntil) return;
    const local = { ...failed, pending: true, error: undefined };
    this.update({ messages: [...this.state.messages.filter((m) => m.id !== id), local], error: null });
    await this.deliver(local);
  }

  /** Flags the conversation for the team (the "Talk to a person" button). */
  async handoff(): Promise<void> {
    if (!this.started) void this.start();
    if (!this.session || this.state.closed) return;
    this.update({ offerHandoff: false, sending: true });
    try {
      const r = await this.transport.request<{ session: string; conversation: WireConversation }>('handoff', { session: this.session });
      this.session = r.session;
      this.update({ sending: false });
      this.apply(r.conversation);
    } catch (e) {
      this.fail(toError(e), { sending: false, offerHandoff: true });
    } finally {
      this.flushSync();
    }
  }

  /** Refetches the conversation from your server. */
  sync(): Promise<void> {
    if (!this.session || this.destroyed) return Promise.resolve();
    if (this.state.sending || this.syncing) {
      this.syncAgain = true;
      return this.syncing ?? Promise.resolve();
    }
    this.syncing = (async () => {
      try {
        const r = await this.transport.request<{ session: string | null; conversation?: WireConversation }>('history', { session: this.session });
        if (!r.session || !r.conversation) {
          // Expired, or the conversation is gone: the next message starts a new one.
          this.session = null;
          this.seen = 0;
          this.disconnectLive();
          this.update({ ticket: null, closed: false, messages: this.state.messages.filter((m) => m.pending || m.error), escalated: false, handoff: false, offerHandoff: false });
        } else {
          this.session = r.session;
          this.apply(r.conversation);
        }
      } catch {
        // Background refresh: keep what's shown and try again on the next tick.
      } finally {
        this.syncing = undefined;
        this.flushSync();
      }
    })();
    return this.syncing;
  }

  /** Tell the client whether the chat is on screen: it clears unread and polls faster while open. */
  setOpen(open: boolean): void {
    if (this.open === open) return;
    this.open = open;
    if (this.pastRetention(this.state.ticket)) this.reset();
    this.update({});
    if (open && !this.liveConnected) void this.sync();
    this.schedule();
  }

  /** Forgets the conversation; the next message starts a new one. */
  reset(): void {
    this.disconnectLive();
    clearTimeout(this.timers.poll);
    this.store.clear();
    this.session = null;
    this.seen = 0;
    this.loaded = true;
    // The visitor stays known: a new conversation doesn't ask again.
    this.state = { ...initialState(), profile: this.state.profile, customer: this.state.customer, ready: true };
    this.update({});
  }

  /** Stops timers and connections. */
  destroy(): void {
    this.destroyed = true;
    this.disconnectLive();
    clearTimeout(this.timers.poll);
    clearTimeout(this.timers.debounce);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onVisibility);
    this.listeners.clear();
  }

  /* ---------------------------------------------------------------- */

  private async deliver(local: ChatMessage) {
    this.update({ sending: true });
    const hadSession = Boolean(this.session);
    const photo = local.pictures?.[0]?.url;
    try {
      const r = await this.transport.request<WireReply>('message', {
        text: local.content,
        ...(photo && { image: photo.slice(photo.indexOf(',') + 1) }),
        session: this.session,
        ...(this.state.customer && { customer: this.state.customer }),
      });
      this.session = r.session;
      const messages = this.state.messages.map((m) =>
        m.id === local.id ? { ...m, id: r.message?.id ?? m.id, createdAt: r.message?.created_at ?? m.createdAt, pending: undefined } : m,
      );
      const reply = typeof r.reply === 'string' ? r.reply : r.reply?.content;
      // "escalated" (a person has it) and "context" carry no reply.
      if (reply && r.status !== 'escalated' && r.status !== 'context') {
        messages.push({ id: `local_${++this.seq}`, role: 'assistant', content: reply, createdAt: new Date().toISOString(), ...(r.sources?.length && { sources: r.sources }), ...(r.products?.length && { products: r.products }) });
      }
      this.update({
        messages,
        sending: false,
        offerHandoff: r.status === 'handoff_offered',
        handoff: this.state.handoff || r.status === 'handoff',
        escalated: this.state.escalated || r.status === 'escalated',
        ...(r.ticket && { ticket: r.ticket }),
      });
      this.emit('status', r.status);
      if (!hadSession) this.connectLive();
    } catch (e) {
      const error = toError(e);
      if (error.code === 'TICKET_CLOSED') {
        // The team closed it since the visitor last looked: show it read-only, and don't keep the message.
        this.closeConversation({ messages: this.state.messages.filter((m) => m.id !== local.id), sending: false });
        return;
      }
      // Told to slow down: sending waits as long as the server said.
      this.update({ messages: this.state.messages.map((m) => (m.id === local.id ? { ...m, pending: undefined, error } : m)), sending: false, ...(error.retryAfter && { waitUntil: Date.now() + error.retryAfter * 1000 }) });
      this.emit('error', error);
    } finally {
      this.flushSync();
    }
  }

  /** Takes the server's conversation as the truth, keeping messages still on their way. */
  private apply(conv: WireConversation) {
    const local = this.state.messages;
    const server: ChatMessage[] = conv.messages
      .filter((m) => !(m.role === 'user' && m.content.startsWith(CONTEXT_PREFIX)))
      .map((m) => {
        const msg: ChatMessage = { id: m.id, role: m.role, content: m.content, createdAt: m.created_at };
        if (m.author === 'agent') msg.agent = m.agent || 'Support';
        else if (m.author === 'system') msg.notice = true;
        // History has no sources; keep the ones the reply came with. A route that predates products leaves those out too.
        const same = (key: 'sources' | 'products') => (m.role === 'assistant' ? local.find((l) => l.role === 'assistant' && l[key] && l.content === m.content)?.[key] : undefined);
        const sources = same('sources') as ChatMessage['sources'];
        if (sources) msg.sources = sources;
        const products = m.products ?? (same('products') as ChatMessage['products']);
        if (products?.length) msg.products = products;
        // The photo already on screen stays: its link changes on every sync.
        const pictures = local.find((l) => l.id === m.id)?.pictures ?? m.pictures;
        if (pictures?.length) msg.pictures = pictures;
        return msg;
      });
    const ids = new Set(server.map((m) => m.id));
    const inFlight = local.filter((m) => (m.pending || m.error) && !ids.has(m.id));
    // A route that predates closed tickets sends none: then nothing changes.
    const t = conv.ticket;
    const closed = t ? t.status === 'closed' : this.state.closed;
    let ticket = this.state.ticket;
    if (t) {
      const { closedAt: before, ...same } = ticket?.id === t.id ? ticket : ({} as Partial<TicketRef>);
      ticket = { ...same, id: t.id, ...(t.status && { status: t.status }), ...(closed && { closedAt: t.closed_at ?? before ?? new Date().toISOString() }) };
    }
    // Closed longer ago than the browser keeps it (the visitor came back late): forget it.
    if (closed && this.pastRetention(ticket)) return this.reset();
    const wasClosed = this.state.closed;
    const handoff = !closed && conv.status === 'handoff';
    const escalated = !closed && conv.escalated;
    this.update({
      messages: [...server, ...inFlight],
      escalated,
      handoff,
      offerHandoff: this.state.offerHandoff && !escalated && !handoff && !closed,
      closed,
      ticket,
    });
    // Nothing more can arrive, unless the team reopens it: then the next look picks it up again.
    if (closed) this.pauseLive();
    else if (wasClosed) this.connectLive();
  }

  /** The ticket is closed: keep what is shown, read-only, and ask the server for when it closed. */
  private closeConversation(patch: Partial<ChatState>) {
    const ticket = this.state.ticket && { ...this.state.ticket, status: 'closed', closedAt: this.state.ticket.closedAt ?? new Date().toISOString() };
    this.pauseLive();
    this.update({ ...patch, closed: true, ticket, escalated: false, handoff: false, offerHandoff: false, needsDetails: false });
    void this.sync();
  }

  /** Whether the ticket closed longer ago than a closed conversation is kept. */
  private pastRetention(ticket: TicketRef | null | undefined): boolean {
    const at = ticket?.status === 'closed' && ticket.closedAt ? Date.parse(ticket.closedAt) : NaN;
    return Number.isFinite(at) && Date.now() - at > this.retention;
  }

  private pauseLive() {
    this.disconnectLive();
    clearTimeout(this.timers.poll);
  }

  private update(patch: Partial<ChatState>) {
    if (this.destroyed) return;
    const before = assistantCount(this.state.messages);
    const next = { ...this.state, ...patch };
    const count = assistantCount(next.messages);
    if (this.open) this.seen = count;
    next.unread = Math.max(0, count - this.seen);
    this.state = next;
    if (this.loaded) this.store.save({ session: this.session, messages: next.messages, seen: this.seen, customer: next.customer, ticket: next.ticket });
    for (const listener of this.listeners) listener(next);
    if (count > before && this.state.ready) {
      this.emit('message', next.messages.filter(isReply).slice(before - count));
    }
  }

  private fail(error: ChatError, patch: Partial<ChatState> = {}) {
    this.update({ ...patch, error });
    this.emit('error', error);
  }

  private emit<K extends keyof ClientEvents>(type: K, payload: ClientEvents[K]) {
    for (const handler of this.handlers[type] ?? []) {
      try {
        (handler as (payload: ClientEvents[K]) => void)(payload);
      } catch (e) {
        console.error(e);
      }
    }
  }

  private flushSync() {
    if (this.syncAgain && !this.state.sending && !this.syncing) {
      this.syncAgain = false;
      void this.sync();
    }
  }

  private connectLive() {
    if (!this.live || !this.session || this.stopLive || this.destroyed || this.state.closed) return this.schedule();
    if (this.transport.listen) {
      this.stopLive = this.transport.listen(() => this.sync());
      this.liveConnected = true;
      return this.schedule();
    }
    this.transport
      .request<WireLive>('live', { session: this.session })
      .then((live) => {
        this.schedule();
        if (this.destroyed || this.stopLive || !live.url || !live.publishable_key || !live.conversation_topic) return;
        this.stopLive = listenRealtime({
          url: live.url,
          key: live.publishable_key,
          topic: live.conversation_topic,
          onEvent: () => {
            clearTimeout(this.timers.debounce);
            this.timers.debounce = setTimeout(() => void this.sync(), 250);
          },
          onStatus: (up) => {
            this.liveConnected = up;
            if (up) {
              this.liveAttempts = 0;
              void this.sync(); // catch up on anything sent while we weren't listening
            } else {
              this.stopLive?.();
              this.stopLive = undefined;
              clearTimeout(this.timers.retry);
              this.timers.retry = setTimeout(() => this.connectLive(), Math.min(60_000, 1000 * 2 ** this.liveAttempts++));
            }
            this.schedule();
          },
        });
      })
      .catch((e) => {
        const error = toError(e);
        if (error.code === 'REALTIME_NOT_CONFIGURED') this.schedule();
        else {
          clearTimeout(this.timers.poll);
          this.fail(error);
        }
      });
  }

  private disconnectLive() {
    clearTimeout(this.timers.retry);
    this.stopLive?.();
    this.stopLive = undefined;
    this.liveConnected = false;
  }

  /** Polls for team replies: often while open, rarely while closed, slowly as a backstop to realtime. */
  private schedule() {
    clearTimeout(this.timers.poll);
    if (!this.live || !this.session || this.destroyed || this.state.closed) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    const ms = this.liveConnected ? 120_000 : this.open ? 10_000 : 60_000;
    this.timers.poll = setTimeout(() => void this.sync().then(() => this.schedule()), ms);
  }

  private onVisibility = () => {
    if (document.visibilityState === 'visible') void this.sync().then(() => this.schedule());
    else clearTimeout(this.timers.poll);
  };
}

function localStoreInMemory(): SessionStore {
  let saved: Saved = { session: null, messages: [], seen: 0, customer: null, ticket: null };
  return {
    load: () => saved,
    save: (s) => (saved = s),
    clear: () => (saved = { session: null, messages: [], seen: 0, customer: null, ticket: null }),
  };
}
