import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Attachment, TicketDetail } from '@/lib/api/types';
import { createImageRefresher } from '@/lib/images/refresh';
import { ScopeContext, type ScopeContextValue } from '@/lib/session/scope-context';
import { TooltipProvider } from '@/components/ui';
import { Transcript } from './TicketDetail';

const HOUR = 3_600_000;
const picture = (n: number, over: Partial<Attachment> = {}): Attachment => ({
  id: `att_${String(n).padStart(32, '0')}`,
  content_type: 'image/jpeg',
  width: 800,
  height: 600,
  size: 90_000,
  url: `https://files.example/att_${n}?sig=a`,
  url_expires_at: new Date(Date.now() + HOUR).toISOString(),
  ...over,
});

const ticket = (messages: TicketDetail['messages']): TicketDetail => ({ messages, replies: [] }) as unknown as TicketDetail;
const message = (id: string, over: Partial<TicketDetail['messages'][number]> = {}): TicketDetail['messages'][number] => ({
  id,
  role: 'user',
  content: 'Hello',
  author: 'customer',
  created_at: '2026-10-19T10:00:00Z',
  ...over,
});

let root: Root | undefined;
afterEach(async () => {
  await act(async () => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

async function render(t: TicketDetail, reload = vi.fn(async () => {}), isPlatformAdmin = false) {
  const ctx = { isPlatformAdmin, seesTokens: isPlatformAdmin, can: () => true } as unknown as ScopeContextValue;
  const refresher = createImageRefresher(reload);
  const container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  const show = (next: TicketDetail) =>
    act(async () =>
      root!.render(
        <ScopeContext.Provider value={ctx}>
          <TooltipProvider>
            <Transcript ticket={next} refresher={refresher} />
          </TooltipProvider>
        </ScopeContext.Provider>,
      ),
    );
  await show(t);
  return { container, reload, show };
}

describe('the ticket transcript', () => {
  const reply = () =>
    ticket([
      message('msg_1', {
        role: 'assistant',
        author: 'assistant',
        content: 'Your order ships today.',
        model: 'openai/gpt-4.1-mini',
        usage: { input_tokens: 900, output_tokens: 40, total_tokens: 940, cost: 0.0123 },
      } as Partial<TicketDetail['messages'][number]>),
    ]);

  it("doesn't show a business which model wrote a reply or what it cost", async () => {
    const { container } = await render(reply());
    expect(container.textContent).toContain('Your order ships today.');
    expect(container.textContent).not.toContain('gpt-4.1-mini');
    expect(container.textContent).not.toContain('$');
  });

  it('shows the model and cost only where tokens are visible', async () => {
    const { container } = await render(reply(), undefined, true);
    expect(container.textContent).toContain('gpt-4.1-mini');
    expect(container.textContent).toContain('$');
  });

  it("shows a customer message's pictures with alt text, above its text", async () => {
    const { container } = await render(ticket([message('msg_1', { content: 'This is the error', attachments: [picture(1), picture(2)] })]));
    const imgs = [...container.querySelectorAll('img')];
    expect(imgs.map((i) => i.getAttribute('alt'))).toEqual(['Picture sent by the customer (1 of 2)', 'Picture sent by the customer (2 of 2)']);
    expect(imgs[0]!.getAttribute('src')).toBe('https://files.example/att_1?sig=a');
    expect(container.querySelector('.bubble-customer')!.textContent).toBe('This is the error');
    // Pictures come first in the document order.
    expect(imgs[0]!.compareDocumentPosition(container.querySelector('.bubble-customer')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows no empty text bubble for a message that is pictures alone', async () => {
    const { container } = await render(ticket([message('msg_1', { content: '', attachments: [picture(1)] })]));
    expect(container.querySelectorAll('img')).toHaveLength(1);
    expect(container.querySelector('.bubble-customer')).toBeNull();
  });

  it('renders messages without pictures exactly as before, even when empty', async () => {
    const { container } = await render(ticket([message('msg_1', { content: 'Just text' }), message('msg_2', { content: '' })]));
    expect(container.querySelectorAll('img')).toHaveLength(0);
    expect([...container.querySelectorAll('.bubble-customer')].map((b) => b.textContent)).toEqual(['Just text', '']);
  });

  it('reloads the ticket once when a picture stops loading, and shows the fresh URL', async () => {
    const t = ticket([message('msg_1', { attachments: [picture(1)] })]);
    const { container, reload, show } = await render(t);
    await act(async () => container.querySelector('img')!.dispatchEvent(new Event('error')));
    await act(async () => void (await new Promise((r) => setTimeout(r, 0))));
    expect(reload).toHaveBeenCalledTimes(1);

    await show(ticket([message('msg_1', { attachments: [picture(1, { url: 'https://files.example/att_1?sig=NEW' })] })]));
    expect(container.querySelector('img')!.getAttribute('src')).toBe('https://files.example/att_1?sig=NEW');
  });

  it('reloads before showing a picture whose link has already expired', async () => {
    const stale = picture(1, { url_expires_at: new Date(Date.now() - 60_000).toISOString() });
    const { reload } = await render(ticket([message('msg_1', { attachments: [stale] })]));
    await act(async () => void (await new Promise((r) => setTimeout(r, 0))));
    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe('messages in a row', () => {
  const metas = (c: HTMLElement) => (c.textContent!.match(/Customer · /g) ?? []).length;
  const at = (min: number) => new Date(Date.UTC(2026, 9, 19, 10, min)).toISOString();

  it('share one name and time', async () => {
    const { container } = await render(ticket([0, 1, 2].map((n) => message(`msg_${n}`, { created_at: at(n) }))));
    expect(container.querySelectorAll('.bubble-customer')).toHaveLength(3);
    expect(metas(container)).toBe(1);
  });

  it('are split by a notice, and by an hour of silence', async () => {
    const notice = message('msg_n', { role: 'assistant', author: 'system', content: 'Sam has joined.', created_at: at(1) });
    const split = await render(ticket([message('msg_1', { created_at: at(0) }), notice, message('msg_2', { created_at: at(2) })]));
    expect(metas(split.container)).toBe(2);
    await split.show(ticket([message('msg_1', { created_at: at(0) }), message('msg_2', { created_at: at(61) })]));
    expect(metas(split.container)).toBe(2);
  });

  it('keep the model and cost on every reply where tokens are visible', async () => {
    const reply = (n: number) => message(`msg_${n}`, { role: 'assistant', author: 'assistant', created_at: at(n), model: 'openai/gpt-4.1-mini', usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2, cost: 0.01 } } as Partial<TicketDetail['messages'][number]>);
    const { container } = await render(ticket([reply(1), reply(2)]), undefined, true);
    expect(container.textContent!.match(/gpt-4\.1-mini/g)).toHaveLength(2);
  });
});

describe('background for the assistant', () => {
  it('shows "[Context only]" messages as a note, not as the customer\'s', async () => {
    const { container } = await render(
      ticket([
        message('msg_1', { content: '[Context only] Chatting on WhatsApp, with the business\'s number +1 555-0100.' }),
        message('msg_2', { content: 'Where is my order?', created_at: '2026-10-19T10:01:00Z' }),
      ]),
    );
    const bubbles = [...container.querySelectorAll('.bubble-customer')].map((b) => b.textContent);
    expect(bubbles).toEqual(['Where is my order?']);
    const note = container.querySelector('[data-testid="context-note"]')!;
    expect(note.textContent).toContain('Background for the assistant');
    expect(note.textContent).toContain("Chatting on WhatsApp, with the business's number +1 555-0100.");
    expect(note.textContent).not.toContain('[Context only]');
  });
});
