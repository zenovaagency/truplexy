import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LiveEvent } from '@/lib/realtime';
import { applyEvent, clearNotifications, markRead, MAX_NOTIFICATIONS, notificationStore, type Notification } from './notifications';

afterEach(() => {
  clearNotifications();
  localStorage.clear();
});

const ev = (event: string, data: Record<string, unknown>, id = `evt_${event}`): LiveEvent => ({ event, payload: { id, type: event, created_at: '2026-12-22T10:00:00Z', data } });
const ticket = { id: 'tkt_1', subject: 'Where is my order?', status: 'open', priority: 'normal', escalated: false };
const customer = (content = 'Any update?', id?: string) => ev('message.created', { conversation_id: 'c1', ticket_id: 'tkt_1', message: { id: 'm1', role: 'user', content } }, id);
const kinds = (l: Notification[]) => l.map((n) => n.kind);

describe('which events become notifications', () => {
  it('a new ticket, a customer reply on a ticket, and a handoff do', () => {
    let l = applyEvent([], ev('ticket.created', { ticket }));
    l = applyEvent(l, customer(), { subject: ticket.subject });
    l = applyEvent(l, ev('conversation.updated', { conversation_id: 'c1', status: 'handoff' }));
    expect(kinds(l)).toEqual(['handoff', 'customer_replied', 'ticket_created']);
    expect(l[1]).toMatchObject({ ticketId: 'tkt_1', subject: 'Where is my order?', read: false });
  });

  it('replies from the team or the assistant, chats without a ticket and background notes do not', () => {
    for (const e of [
      ev('message.created', { ticket_id: 'tkt_1', message: { role: 'assistant', content: 'Hi' } }),
      ev('message.created', { conversation_id: 'c1', message: { role: 'user', content: 'Hi' } }),
      customer('[Context only] Customer is Ann'),
    ])
      expect(applyEvent([], e)).toEqual([]);
  });

  it('an edit does only when it escalates a ticket known not to be escalated', () => {
    const escalated = ev('ticket.updated', { ticket: { ...ticket, escalated: true } });
    expect(applyEvent([], ev('ticket.updated', { ticket }), { escalated: false })).toEqual([]);
    expect(applyEvent([], escalated, { escalated: true })).toEqual([]);
    expect(applyEvent([], escalated)).toEqual([]);
    expect(kinds(applyEvent([], escalated, { escalated: false }))).toEqual(['escalated']);
  });

  it('counts an event delivered twice once', () => {
    const l = applyEvent([], customer());
    expect(applyEvent(l, customer())).toBe(l);
  });

  it('a later ticket event names a reply that came without a subject', () => {
    const l = applyEvent(applyEvent([], customer()), ev('ticket.updated', { ticket }));
    expect(l).toHaveLength(1);
    expect(l[0]!.subject).toBe('Where is my order?');
  });

  it("deleting a ticket removes its notifications, and only its", () => {
    let l = applyEvent([], ev('ticket.created', { ticket }));
    l = applyEvent(l, ev('ticket.created', { ticket: { ...ticket, id: 'tkt_2' } }, 'evt_2'));
    l = applyEvent(l, ev('ticket.updated', { ticket: { id: 'tkt_1' }, deleted: true }));
    expect(l.map((n) => n.ticketId)).toEqual(['tkt_2']);
  });

  it('keeps the newest', () => {
    let l: Notification[] = [];
    for (let i = 0; i < MAX_NOTIFICATIONS + 5; i++) l = applyEvent(l, customer('Hi', `evt_${i}`));
    expect(l).toHaveLength(MAX_NOTIFICATIONS);
    expect(l[0]!.id).toBe(`evt_${MAX_NOTIFICATIONS + 4}`);
  });
});

describe('the stored list', () => {
  it('is separate per person and bot, and tells its listeners', () => {
    const a = notificationStore('u1', { tenant: 'acme', bot: 'support' });
    const heard = vi.fn();
    a.subscribe(heard);
    a.update((l) => applyEvent(l, customer()));
    expect(heard).toHaveBeenCalledTimes(1);
    expect(a.get()).toHaveLength(1);
    expect(notificationStore('u1', { tenant: 'acme', bot: 'sales' }).get()).toEqual([]);
    expect(notificationStore('u2', { tenant: 'acme', bot: 'support' }).get()).toEqual([]);
    a.update((l) => markRead(l));
    expect(a.get()[0]!.read).toBe(true);
    a.update((l) => markRead(l));
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it('never stores what the customer wrote, and is gone after signing out', () => {
    const scope = { tenant: 'acme', bot: 'support' };
    notificationStore('u1', scope).update((l) => applyEvent(l, customer('my card number is 4242')));
    expect(JSON.stringify({ ...localStorage })).toContain('customer_replied');
    expect(JSON.stringify({ ...localStorage })).not.toContain('4242');
    clearNotifications();
    expect(Object.keys(localStorage)).toEqual([]);
    expect(notificationStore('u1', scope).get()).toEqual([]);
  });
});
