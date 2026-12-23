import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { configureApi } from '@/lib/api/client';
import type { AccessEvent } from '@/lib/api/types';
import { ScopeContext, type ScopeContextValue } from '@/lib/session/scope-context';
import { TooltipProvider } from '@/components/ui';
import LogsPage, { PlatformAccess } from './LogsPage';

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
const at = '2026-12-24T09:00:00Z';
const EVENTS: AccessEvent[] = [
  { id: 3, actor: 'truplexy', staff: true, action: 'ticket.viewed', target: 'tkt_1', created_at: at },
  { id: 2, actor: 'u1', actor_email: 'ann@acme.test', staff: false, action: 'customers.listed', created_at: at },
];

let root: Root | undefined;
afterEach(async () => {
  await act(async () => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
  configureApi({ transport: (req) => fetch(req), getToken: async () => null });
});
const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 20))));

async function render(page: ReactNode, answer: (url: URL) => unknown) {
  const asked: string[] = [];
  configureApi({
    getToken: async () => 'token',
    transport: async (req) => {
      const url = new URL(req.url, 'http://localhost');
      asked.push(url.pathname.replace(/^.*\/v\d/, '') + url.search);
      return json(answer(url));
    },
  });
  const container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  const ctx = { scope: { tenant: 'acme', bot: 'support' }, can: () => true } as unknown as ScopeContextValue;
  await act(async () => {
    root!.render(
      <MemoryRouter>
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
          <ScopeContext.Provider value={ctx}>
            <TooltipProvider>{page}</TooltipProvider>
          </ScopeContext.Provider>
        </QueryClientProvider>
      </MemoryRouter>,
    );
  });
  await settle();
  return { container, asked };
}
const press = async (c: HTMLElement, text: string) => {
  const button = [...c.querySelectorAll('button')].find((b) => b.textContent?.trim() === text);
  expect(button, text).toBeTruthy();
  await act(async () => button!.click());
  await settle();
};

describe('who opened customer data', () => {
  it('is a second view of the Logs page, loaded only when opened', async () => {
    const { container, asked } = await render(<LogsPage />, (url) =>
      url.pathname.endsWith('/members') ? { data: [{ user_id: 'u1', name: 'Ann Lee', email: 'ann@acme.test' }] } : url.pathname.endsWith('/access-log') ? { data: EVENTS } : { data: [] },
    );
    expect(asked.some((a) => a.startsWith('/access-log'))).toBe(false);
    await press(container, 'Customer data views');
    expect(container.textContent).toContain('Truplexy opened ticket tkt_1');
    expect(container.textContent).toContain('Truplexy staff');
    expect(container.textContent).toContain('Ann Lee opened the customer list');
    await press(container, 'Changes');
    expect(container.textContent).toContain('Nothing logged yet');
  });

  it('loads the next page with the cursor it was given', async () => {
    const { container, asked } = await render(<LogsPage />, (url) =>
      !url.pathname.endsWith('/access-log') ? { data: [] } : url.searchParams.get('cursor') ? { data: [{ ...EVENTS[1], id: 1, action: 'playground.used' }] } : { data: EVENTS, next_cursor: '2' },
    );
    await press(container, 'Customer data views');
    await press(container, 'Load more');
    expect(asked).toContain('/access-log?cursor=2');
    expect(container.textContent).toContain('used the playground');
  });

  it('shows platform admins which business and person, staff first', async () => {
    const { container, asked } = await render(<PlatformAccess />, (url) =>
      url.pathname.endsWith('/platform/access-log')
        ? {
            data: [
              { id: 9, actor: 'service', staff: true, action: 'businesses.listed', created_at: at, tenant_id: '_platform', tenant_name: '' },
              { id: 8, actor: 'u9', actor_email: 'admin@truplexy.test', staff: true, action: 'ticket.viewed', target: 'tkt_1', created_at: at, tenant_id: 'acme', tenant_name: 'Acme' },
            ],
          }
        : { data: [] },
    );
    expect(asked).toContain('/platform/access-log?staff=true');
    expect(container.textContent).toContain('Admin key opened the business list · All businesses');
    expect(container.textContent).toContain('admin@truplexy.test opened ticket tkt_1 · Acme');
  });
});
