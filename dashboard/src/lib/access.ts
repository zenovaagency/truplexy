import type { AccessEvent } from '@/lib/api/types';
import { humanize } from '@/lib/format';

const VERB: Record<string, string> = {
  'tickets.listed': 'opened the ticket list',
  'ticket.viewed': 'opened ticket',
  'ticket.opened': 'created a ticket',
  'live_chats.opened': 'opened the live chats',
  'customers.listed': 'opened the customer list',
  'customer.viewed': 'opened customer',
  'customer.added': 'added a customer',
  'queries.listed': 'opened the query list',
  'query.viewed': 'opened query',
  'query.opened': 'created a query',
  'suggestions.listed': 'opened the suggestions learned from tickets',
  'tool.tested': 'tested tool',
  'playground.used': 'used the playground',
  'users.listed': 'opened the user list',
  'user.viewed': 'opened user',
  'user.added': 'added a user',
  'businesses.listed': 'opened the business list',
  'business.viewed': 'opened business',
};

export function describeAccess(e: AccessEvent) {
  return { verb: VERB[e.action] ?? humanize(e.action).toLowerCase(), target: e.target ?? '' };
}

/** Who it was. A business sees "Truplexy" for Truplexy's own staff. */
export function accessActor(e: AccessEvent, nameOf?: (userId: string) => string | undefined) {
  if (e.actor === 'truplexy') return 'Truplexy';
  if (e.actor === 'service') return 'Admin key';
  return nameOf?.(e.actor) ?? e.actor_email ?? e.actor;
}
