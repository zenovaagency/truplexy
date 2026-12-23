import { act } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { clearNotifications } from '@/lib/notifications';
import type { LiveEvent } from '@/lib/realtime';
import { cleanup, click, renderPage, text } from '@/test-utils';
import { NotificationBell } from './NotificationBell';

let send: (e: LiveEvent) => void = () => {};
vi.mock('@/lib/realtime', () => ({
  useLiveUpdates: (onEvent: (e: LiveEvent) => void) => {
    send = onEvent;
    return 'live';
  },
}));

afterEach(async () => {
  await cleanup();
  clearNotifications();
  localStorage.clear();
  vi.restoreAllMocks();
});

const created = (n: number): LiveEvent => ({
  event: 'ticket.created',
  payload: { id: `evt_${n}`, type: 'ticket.created', created_at: '2026-12-22T10:00:00Z', data: { ticket: { id: `tkt_${n}`, subject: `Order ${n}`, status: 'open' } } },
});
const bell = () => document.querySelector('[aria-label^="Notifications"]');

it('counts what arrives, lists it, and clears the count on "Mark all read"', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  await renderPage([{ path: '/overview', element: <NotificationBell /> }], '/overview', () => undefined);
  expect(bell()?.getAttribute('aria-label')).toBe('Notifications');

  // One at a time: the ring count and the unread count are equal here, and must not share a React key.
  for (const n of [1, 2]) await act(async () => send(created(n)));
  expect(bell()?.getAttribute('aria-label')).toBe('Notifications, 2 unread');
  expect(error.mock.calls.filter(([m]) => String(m).includes('same key'))).toEqual([]);

  await click(bell());
  expect(text()).toContain('Order 1');
  expect(text()).toContain('Order 2');
  await click([...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Mark all read')));
  expect(bell()?.getAttribute('aria-label')).toBe('Notifications');
});
