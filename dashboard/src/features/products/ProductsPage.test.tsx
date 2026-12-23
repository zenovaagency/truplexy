import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Product } from '@/lib/api/types';
import { button, cleanup, click, field, json, renderPage, text, tick, type, type FakeApi } from '@/test-utils';
import ProductsPage, { ImportReviewPage } from './ProductsPage';

vi.mock('@/lib/notify', () => ({ notifySuccess: vi.fn(), notifyError: vi.fn(), notifyInfo: vi.fn() }));

afterEach(cleanup);

const mug: Product = {
  id: 'prd_mug',
  tenant_id: 'acme',
  bot_id: 'support',
  name: 'Blue mug',
  sku: 'MUG-1',
  description: 'Big and blue.',
  price: '12.5',
  currency: 'USD',
  stock: 0,
  url: 'https://shop.test/mug',
  image_url: '',
  status: 'active',
  source: 'manual',
  properties: {},
  created_at: '2026-10-01T00:00:00Z',
  updated_at: '2026-10-20T00:00:00Z',
};

const routes = [{ path: '/products/:productId?', element: <ProductsPage /> }];

const fakeApi: FakeApi = ({ method, path, body }) => {
  if (path === '/products' && method === 'GET') return json(200, { data: [mug] });
  if (path === '/products/imports') return json(200, { data: [] });
  if (path === '/properties') return json(200, { data: [] });
  if (path === `/products/${mug.id}` && method === 'GET') return json(200, mug);
  if (path === `/products/${mug.id}` && method === 'PATCH') return json(200, { ...mug, ...(body as object) });
  return undefined;
};

describe('Products', () => {
  it('list prices and stock', async () => {
    await renderPage(routes, '/products', fakeApi);
    expect(text()).toContain('Blue mug');
    expect(text()).toContain('$12.50');
    expect(text()).toContain('Sold out');
  });

  it('open from the address, and save only what changed', async () => {
    const { calls } = await renderPage(routes, `/products/${mug.id}`, fakeApi);
    await tick();
    await type(field('Price'), '13');
    await click(button('Save product'));
    expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ price: '13' });
  });

  it('import a whole store from its address, and read on until it is ready', async () => {
    const imp = { id: 'imp_s', source: 'url', name: 'https://shop.test', method: 'store', status: 'processing', item_count: 40, truncated: false, created: 0, updated: 0, skipped: 0, created_at: mug.created_at, updated_at: mug.updated_at };
    const draft = { name: 'Kettle', sku: '', description: '', price: '30', currency: 'USD', stock: null, url: 'https://shop.test/kettle', image_url: '', properties: {}, problems: [], exists: false };
    const { calls } = await renderPage([...routes, { path: '/products/imports/:importId', element: <ImportReviewPage /> }], '/products', (c) => {
      if (c.path === '/products/imports' && c.method === 'POST') return json(201, imp);
      if (c.path === '/products/imports/imp_s') return json(200, imp);
      if (c.path === '/products/imports/imp_s/process') return json(200, { ...imp, status: 'ready', item_count: 120, items: Array.from({ length: 120 }, (_, i) => ({ ...draft, name: `Kettle ${i}` })) });
      return fakeApi(c);
    });
    // The menu opens on a key press in the test browser.
    button('Import')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await tick();
    await click([...document.querySelectorAll<HTMLElement>('[role=menuitem]')].find((e) => e.textContent!.includes('From a store'))!);
    await type(field('Store address'), 'shop.test');
    await click(button('Find products'));
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ source: 'store', url: 'https://shop.test' });
    expect(text()).toContain('40 products found so far');
    await tick(1000);
    expect(text()).toContain('120 products found');
    // Long lists are drawn a page at a time; every ticked one is saved.
    expect(document.querySelectorAll('input[aria-label="Price"]')).toHaveLength(100);
    expect(button('Save 120 products')).toBeDefined();
  });

  it('connect a Meta catalog, for people who may', async () => {
    const api: FakeApi = (c) => {
      if (c.path === '/products/meta-catalog') return json(200, c.method === 'PUT' ? { connected: true, available: true, catalog_id: '123456789', name: 'Spring', product_count: 12 } : { connected: false, available: true });
      return fakeApi(c);
    };
    const { calls } = await renderPage(routes, '/products', api);
    await tick();
    await click(button('Connect'));
    await type(field('Catalog ID'), '123456789');
    await type(field('Access token'), 'EAAB'.repeat(8));
    await click(button('Connect catalog'));
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ catalog_id: '123456789', access_token: 'EAAB'.repeat(8) });
    expect(text()).toContain('Spring · 12 products');
    cleanup();
    await renderPage(routes, '/products', api, ['products.read', 'products.write']);
    await tick();
    expect(text()).not.toContain('Meta catalog');
  });

  it('are read-only for viewers', async () => {
    await renderPage(routes, `/products/${mug.id}`, fakeApi, ['products.read']);
    await tick();
    expect(button('Save product')).toBeUndefined();
    expect(button('Add product')).toBeUndefined();
    expect(button('Import')).toBeUndefined();
  });
});
