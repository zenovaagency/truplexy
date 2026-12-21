import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { toast } from 'sonner';
import { button, cleanup, click, dropdown, json, renderPage, text, tick } from '@/test-utils';
import { TicketDetail } from './TicketDetail';

vi.mock('@/lib/notify', () => ({ notifySuccess: vi.fn(), notifyError: vi.fn(), notifyInfo: vi.fn(), notifyWarning: vi.fn() }));
vi.mock('sonner', () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), info: vi.fn(), error: vi.fn(), loading: vi.fn(() => 'working'), dismiss: vi.fn() }) }));

afterEach(cleanup);

const at = '2026-12-22T10:00:00Z';
const ticket = (over: object = {}) => ({ id: 'tkt_1', subject: 'Late parcel', status: 'open', source: 'customer', escalated: false, handed_off: false, conversation_id: 'conv_1', messages: [], replies: [], created_at: at, updated_at: at, ...over });
const open = (over: object, permissions?: Parameters<typeof renderPage>[3]) =>
  renderPage([{ path: '/', element: <TicketDetail id="tkt_1" /> }], '/', ({ path }) => (path === '/tickets/tkt_1' ? json(200, ticket(over)) : undefined), permissions);

describe('the ticket header', () => {
  it('has status and assignee at hand, and one way to take over', async () => {
    await open({});
    expect(dropdown('Status')!.hasAttribute('disabled')).toBe(false);
    expect(text()).toContain('Unassigned');
    expect([...document.querySelectorAll('button')].filter((b) => b.textContent?.trim() === 'Take over')).toHaveLength(1);
    expect(button('Hand back')).toBeUndefined();
  });

  it('offers Hand back once a person has the conversation', async () => {
    await open({ escalated: true });
    expect(button('Hand back')).toBeDefined();
    expect(button('Take over')).toBeUndefined();
  });

  it('only shows status and assignee to a role that cannot change tickets', async () => {
    await open({ escalated: true }, ['tickets.read']);
    expect(dropdown('Status')!.hasAttribute('disabled')).toBe(true);
    expect(button('Unassigned')!.disabled).toBe(true);
    expect(button('Hand back')).toBeUndefined();
    expect(text()).toContain('Your role can read tickets but not reply to them.');
  });
});

describe('training the bot from a ticket', () => {
  it('ends its loading toast and says the draft is ready, even after moving on to another ticket', async () => {
    let answer = (_: Response) => {};
    const answered = ticket({ messages: [{ id: 'm1', role: 'assistant', author: 'agent', agent: 'Sam', content: 'It ships today.', created_at: at }] });
    const { router } = await renderPage(
      [{ path: '/', element: <TicketDetail id="tkt_1" /> }, { path: '/elsewhere', element: null }],
      '/',
      ({ path, method }) => (path === '/tickets/tkt_1' ? json(200, answered) : method === 'POST' ? new Promise<Response>((r) => (answer = r)) : undefined),
    );
    const more = document.querySelector('[aria-label="More actions"]')!;
    await act(async () => void more.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
    await click([...document.querySelectorAll('[role="menuitem"]')].find((i) => i.textContent?.includes('Train bot')));
    expect(toast.loading).toHaveBeenCalledTimes(1);
    await act(async () => void (await router.navigate('/elsewhere')));
    expect(toast.dismiss).not.toHaveBeenCalled();
    answer(json(200, { id: 'sug_1' }));
    await tick();
    expect(toast.dismiss).toHaveBeenCalledWith('working');
    expect(toast.success).toHaveBeenCalledWith('Draft article ready', expect.anything());
  });
});
