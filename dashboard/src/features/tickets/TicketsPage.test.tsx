import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configureApi } from '@/lib/api/client';
import { ScopeContext, type ScopeContextValue } from '@/lib/session/scope-context';
import { ConfirmProvider, TooltipProvider } from '@/components/ui';
import { choose, click, dropdown } from '@/test-utils';
import TicketsPage from './TicketsPage';

vi.mock('@/lib/notify', () => ({ notifySuccess: vi.fn(), notifyError: vi.fn(), notifyInfo: vi.fn() }));

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const counts = { needs_reply: 0, escalated: 0, open: 0, all: 0, mine: 0, overdue: 0, unassigned: 0 };

let root: Root | undefined;
let container: HTMLDivElement;
let listCalls: URLSearchParams[] = [];

afterEach(async () => {
  await act(async () => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
  listCalls = [];
  vi.restoreAllMocks();
  configureApi({ transport: (req) => fetch(req) });
});

const tick = (ms = 20) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));

async function render(url: string, { channels = false, tickets = [] as object[] } = {}) {
  configureApi({
    getToken: async () => null,
    transport: async (req) => {
      const u = new URL(req.url);
      const path = u.pathname.replace(/^\/v3/, '');
      if (path === '/tickets') {
        listCalls.push(u.searchParams);
        return json(200, { data: tickets, counts });
      }
      if (path === '/channels') return json(200, { data: channels ? [{ id: 'ch_1', name: 'Storefront', type_id: 'web', type_label: 'Chat' }] : [] });
      return json(404, { error: { code: 'NOT_FOUND', message: 'No.' } });
    },
  });
  const ctx = { scope: { tenant: 'acme', bot: 'support' }, bot: { id: 'support', name: 'Aria' }, bots: [], href: (p = '') => `/${p}`, can: () => true } as unknown as ScopeContextValue;
  const router = createMemoryRouter([{ path: '/tickets/:ticketId?', element: <TicketsPage /> }], { initialEntries: [url] });
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => {
    root!.render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ScopeContext.Provider value={ctx}>
          <TooltipProvider>
            <ConfirmProvider>
              <RouterProvider router={router} />
            </ConfirmProvider>
          </TooltipProvider>
        </ScopeContext.Provider>
      </QueryClientProvider>,
    );
  });
  await tick();
  await tick();
  return router;
}

const openFilters = () => click(container.querySelector('[aria-label="Filters"]'));
const chip = (label: string) => container.querySelector(`[aria-label="Remove filter: ${label}"]`);
const lastCall = () => listCalls[listCalls.length - 1];

describe('moving through the queue', () => {
  it('J, K and Escape work while a ticket in the list has focus, as it does after a click', async () => {
    // The list stays beside the open ticket only on a wide screen.
    vi.spyOn(window, 'matchMedia').mockImplementation((q) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);
    const at = '2026-12-22T10:00:00Z';
    const tickets = ['tkt_1', 'tkt_2'].map((id) => ({ id, subject: `Subject ${id}`, status: 'open', priority: 'normal', escalated: false, needs_reply: true, created_at: at, updated_at: at, last_message_at: at }));
    const router = await render('/tickets/tkt_1', { tickets });
    const row = container.querySelector<HTMLElement>('[data-id="tkt_1"] a')!;
    const press = async (key: string) => {
      await act(async () => void row.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })));
      return router.state.location.pathname;
    };
    expect(await press('j')).toBe('/tickets/tkt_2');
    expect(await press('k')).toBe('/tickets/tkt_1');
    expect(await press('Escape')).toBe('/tickets');
  });
});

describe('ticket filters', () => {
  it('a link for closed tickets lands on All, not the open-only default', async () => {
    await render('/tickets?status=closed');
    expect(lastCall().get('view')).toBe('all');
    expect(lastCall().get('status')).toBe('closed');
  });

  it('picking Closed switches to All, and an open-only view drops it again', async () => {
    const router = await render('/tickets');
    await openFilters();
    await choose(dropdown('Status'), 'closed');
    expect(router.state.location.search).toContain('status=closed');
    expect(router.state.location.search).toContain('view=all');
    expect(lastCall().get('view')).toBe('all');

    const mine = [...container.querySelectorAll('[role="radio"], button')].find((b) => b.textContent?.startsWith('Mine')) as HTMLElement;
    await act(async () => mine.click());
    await tick();
    expect(router.state.location.search).not.toContain('status=closed');
    expect(router.state.location.search).toContain('view=mine');
  });

  it('changing the category loads that category', async () => {
    await render('/tickets?view=all&category=billing');
    expect(lastCall().get('category')).toBe('billing');
    await openFilters();
    await choose(dropdown('Category'), 'technical');
    expect(lastCall().get('category')).toBe('technical');
  });

  it('shows a chip for each filter a link carries, and removes that one alone', async () => {
    const router = await render('/tickets?view=all&category=billing&channel=ch_1', { channels: true });
    expect(dropdown('Category')).toBeNull();
    expect(chip('Storefront')).not.toBeNull();
    await click(chip('Payments & billing'));
    expect(router.state.location.search).toBe('?view=all&channel=ch_1');
    expect(lastCall().get('category')).toBeNull();
    expect(chip('Payments & billing')).toBeNull();
  });

  it('clears the customer filter, which only a link can set, from its chip', async () => {
    const router = await render('/tickets?view=all&customer=cus_1');
    expect(lastCall().get('customer')).toBe('cus_1');
    await click(chip('From cus_1'));
    expect(router.state.location.search).toBe('?view=all');
  });
});

describe('a row in the queue', () => {
  const at = '2026-12-22T10:00:00Z';
  const row = (over: object) => ({ id: 'tkt_1', subject: 'Late parcel', status: 'open', escalated: false, handed_off: false, needs_reply: false, created_at: at, updated_at: at, ...over });
  const text = () => container.querySelector('[data-id="tkt_1"]')!.textContent!;

  it('says a ticket is closed, but not that it is open', async () => {
    await render('/tickets', { tickets: [row({})] });
    expect(text()).toContain('Late parcel');
    expect(text()).not.toMatch(/open|closed/i);
    await act(async () => root?.unmount());
    await render('/tickets?view=all', { tickets: [row({ status: 'closed' })] });
    expect(text()).toContain('Closed');
  });

  it('says a ticket is escalated, except in the view that holds only those', async () => {
    await render('/tickets', { tickets: [row({ escalated: true })] });
    expect(text()).toContain('Escalated');
    await act(async () => root?.unmount());
    await render('/tickets?view=escalated', { tickets: [row({ escalated: true })] });
    expect(text()).not.toContain('Escalated');
  });

  it('names who has it and whether it needs a reply, for screen readers', async () => {
    await render('/tickets', { tickets: [row({ needs_reply: true, assignee_name: 'Sam Lee' })] });
    expect(text()).toContain('Needs reply: ');
    expect(text()).toContain('Assigned to Sam Lee');
  });
});
