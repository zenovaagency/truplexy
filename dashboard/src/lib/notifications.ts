import { isContextOnly } from '@/features/tickets/background';
import type { Scope } from '@/lib/api/client';
import type { LiveEvent } from '@/lib/realtime';

/**
 * What the bell shows. The API has no notifications endpoint, so this is a list of the live events this
 * browser saw while the dashboard was open, kept per person, business and bot. It holds IDs, ticket
 * subjects and times only, never what a customer wrote, and signing out clears it.
 */
export type NotificationKind = 'ticket_created' | 'customer_replied' | 'handoff' | 'escalated';

export interface Notification {
  /** The live event's ID: an event delivered twice is one item. */
  id: string;
  kind: NotificationKind;
  ticketId?: string;
  subject?: string;
  at: string;
  read: boolean;
}

/** What the page already knows of a ticket, before this event. */
export type KnownTicket = { subject?: string; escalated?: boolean } | undefined;

export const MAX_NOTIFICATIONS = 50;
const PREFIX = 'truplexy.notifications.';

interface EventData {
  ticket_id?: string;
  deleted?: boolean;
  ticket?: { id?: string; subject?: string; status?: string; escalated?: boolean };
  message?: { role?: string; content?: string };
}

/** The notification an event makes, if any. Most events are edits, AI replies or chats without a ticket. */
function toNotification({ event, payload }: LiveEvent, known: KnownTicket): Notification | null {
  const data = (payload.data ?? {}) as EventData;
  const make = (kind: NotificationKind, ticketId?: string, subject?: string): Notification | null =>
    payload.id ? { id: payload.id, kind, ticketId, subject, at: payload.created_at ?? new Date().toISOString(), read: false } : null;

  switch (event) {
    case 'ticket.created':
      return data.ticket?.id ? make('ticket_created', data.ticket.id, data.ticket.subject) : null;
    case 'message.created':
      // The team's and the assistant's own messages arrive here too, as do chats that never became a ticket.
      return data.ticket_id && data.message?.role === 'user' && !isContextOnly(data.message.content) ? make('customer_replied', data.ticket_id, known?.subject) : null;
    case 'conversation.updated':
      return make('handoff');
    case 'ticket.updated':
      // Sent on every edit, so only a ticket known not to be escalated until now counts.
      return data.ticket?.id && data.ticket.escalated && known?.escalated === false ? make('escalated', data.ticket.id, data.ticket.subject) : null;
    default:
      return null;
  }
}

/** The list after an event. Returns the same array when nothing changed. */
export function applyEvent(list: Notification[], e: LiveEvent, known?: KnownTicket): Notification[] {
  const { ticket, deleted } = (e.payload.data ?? {}) as EventData;
  if (deleted && ticket?.id) return list.some((n) => n.ticketId === ticket.id) ? list.filter((n) => n.ticketId !== ticket.id) : list;

  let next = list;
  // Messages don't carry their ticket's subject; the ticket events around them do.
  if (ticket?.id && ticket.subject) next = withSubject(next, ticket.id, ticket.subject);
  const made = toNotification(e, known);
  if (made && !next.some((n) => n.id === made.id)) next = [made, ...next].slice(0, MAX_NOTIFICATIONS);
  return next;
}

export function withSubject(list: Notification[], ticketId: string, subject: string): Notification[] {
  return list.some((n) => n.ticketId === ticketId && n.subject !== subject) ? list.map((n) => (n.ticketId === ticketId ? { ...n, subject } : n)) : list;
}

/** Marks what `match` picks as read (everything by default). */
export function markRead(list: Notification[], match: (n: Notification) => boolean = () => true): Notification[] {
  return list.some((n) => !n.read && match(n)) ? list.map((n) => (!n.read && match(n) ? { ...n, read: true } : n)) : list;
}

/* ------------------------------------------------------------------ */
/* Storage                                                             */
/* ------------------------------------------------------------------ */

export interface NotificationStore {
  get: () => Notification[];
  update: (fn: (list: Notification[]) => Notification[]) => void;
  subscribe: (listener: () => void) => () => void;
}

const stores = new Map<string, NotificationStore & { reload: () => void }>();

function read(key: string): Notification[] | null {
  try {
    const raw = localStorage.getItem(key);
    const list: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? (list as Notification[]) : [];
  } catch {
    return null;
  }
}

/** The list of one person for one bot. The same scope always gives the same store. */
export function notificationStore(userId: string, scope: Scope): NotificationStore {
  const key = `${PREFIX}${userId}.${scope.tenant}.${scope.bot}`;
  const existing = stores.get(key);
  if (existing) return existing;

  let list = read(key) ?? [];
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach((l) => l());
  const store = {
    get: () => list,
    update: (fn: (l: Notification[]) => Notification[]) => {
      // Another tab may have written since: start from what is stored, or from memory where storage is blocked.
      const base = read(key) ?? list;
      const next = fn(base);
      if (next === base && JSON.stringify(base) === JSON.stringify(list)) return;
      list = next;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* Storage full or blocked: the list lasts until the page closes. */
      }
      tell();
    },
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    reload: () => {
      list = read(key) ?? list;
      tell();
    },
  };
  stores.set(key, store);
  return store;
}

if (typeof window !== 'undefined') {
  // Other tabs' changes, e.g. marking everything read there.
  window.addEventListener('storage', (e) => {
    if (e.key === null) stores.forEach((s) => s.reload());
    else stores.get(e.key)?.reload();
  });
}

/** Forgets every list in this browser, when the person signs out. */
export function clearNotifications() {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
  stores.clear();
}
