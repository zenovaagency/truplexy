import { act, StrictMode, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { TicketStatusBadge } from '@/components/domain/badges';
import { Badge } from './display';

let root: Root | undefined;
let container: HTMLElement;
afterEach(async () => {
  await act(async () => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

async function render(node: ReactNode) {
  if (!root) {
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  }
  await act(async () => root!.render(<StrictMode>{node}</StrictMode>));
}
const glyph = () => container.querySelector<HTMLElement>('[data-glyph]');

describe('status badges', () => {
  it('take their icon from `glyph`, `pulse`, or the tone of a plain `dot`', async () => {
    await render(<Badge tone="live" dot>Connected</Badge>);
    expect(glyph()?.dataset.glyph).toBe('done');
    await render(<Badge tone="danger" dot>Deleted</Badge>);
    expect(glyph()?.dataset.glyph).toBe('failed');
    await render(<Badge tone="live" pulse>Live</Badge>);
    expect(glyph()?.dataset.glyph).toBe('live');
    await render(<Badge tone="neutral" dot glyph="draft">Draft</Badge>);
    expect(glyph()?.dataset.glyph).toBe('draft');
  });

  it('add no text to the label, and leave plain labels without an icon', async () => {
    await render(<Badge tone="live" dot>Connected</Badge>);
    expect(container.textContent).toBe('Connected');
    expect(glyph()?.getAttribute('aria-hidden')).toBe('true');
    await render(<Badge tone="accent">Default</Badge>);
    expect(glyph()).toBeNull();
  });

  it('ease a new icon in when the status changes, but not the first one', async () => {
    await render(<TicketStatusBadge status="open" />);
    expect(glyph()?.dataset.glyph).toBe('open');
    expect(glyph()?.className).not.toContain('animate-glyph-in');
    await render(<TicketStatusBadge status="closed" />);
    expect(glyph()?.dataset.glyph).toBe('done');
    expect(glyph()?.className).toContain('animate-glyph-in');
  });
});
