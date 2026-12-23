import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useHotkeys } from '@/hooks';
import { choose, click, dropdown, openDropdown } from '@/test-utils';
import { DataTable, Field, Select, type SelectProps } from '.';

let root: Root | undefined;
afterEach(async () => {
  await act(async () => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
});

async function render(node: React.ReactNode) {
  const container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root!.render(node));
  return container;
}

const OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'closed', label: 'Closed' },
];

function Controlled({ onPick, start = '', ...rest }: { onPick: (v: string) => void; start?: string } & Partial<SelectProps>) {
  const [v, setV] = useState(start);
  return <Select aria-label="Status" options={OPTIONS} {...rest} value={v} onChange={(e) => (setV(e.target.value), onPick(e.target.value))} />;
}

describe('Select', () => {
  it('picks an option, and goes back to the empty one', async () => {
    const onPick = vi.fn();
    await render(<Controlled onPick={onPick} placeholder="Any status" />);
    expect(dropdown('Status')!.textContent).toBe('Any status');
    await choose(dropdown('Status'), 'closed');
    expect(dropdown('Status')!.textContent).toBe('Closed');
    await choose(dropdown('Status'), '');
    expect(dropdown('Status')!.textContent).toBe('Any status');
    expect(onPick.mock.calls).toEqual([['closed'], ['']]);
  });

  it('lists grouped options under their headings', async () => {
    await render(<Controlled onPick={() => {}} options={[{ label: 'Loyalty tier', options: [{ value: 'tier=gold', label: 'Gold' }] }, { value: 'none', label: 'None' }]} />);
    expect(await openDropdown(dropdown('Status'))).toEqual(['tier=gold', 'none']);
    expect(document.querySelector('[role="group"]')?.textContent).toContain('Loyalty tier');
  });

  it('says so when its value is not one of the options', async () => {
    await render(<Controlled onPick={() => {}} start="gone" />);
    expect(dropdown('Status')!.textContent).toBe('Choose…');
  });

  it('ignores values its form reports that nobody picked', async () => {
    const onPick = vi.fn();
    const c = await render(
      <form>
        <Controlled onPick={onPick} start="open" />
      </form>,
    );
    const hidden = c.querySelector('select')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(hidden, '');
      hidden.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(onPick).not.toHaveBeenCalled();
  });

  it("is a field's control: labelled, described and marked invalid", async () => {
    const c = await render(
      <Field label="Status" hint="Now open." error="Pick one.">
        <Select value="" options={OPTIONS} />
      </Field>,
    );
    const trigger = c.querySelector('[role="combobox"]')!;
    expect(c.querySelector('label')!.htmlFor).toBe(trigger.id);
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    expect(trigger.getAttribute('aria-describedby')).toContain('-err');
  });

  it("picking in a table row doesn't open the row", async () => {
    const onRow = vi.fn();
    const onPick = vi.fn();
    await render(
      <DataTable
        rows={[{ id: '1' }]}
        getKey={(r) => r.id}
        onRowClick={onRow}
        card={() => null}
        columns={[
          { key: 'name', header: 'Name', cell: () => 'Ann' },
          { key: 'status', header: 'Status', cell: () => <Controlled onPick={onPick} /> },
        ]}
      />,
    );
    await choose(dropdown('Status'), 'closed');
    expect(onPick).toHaveBeenCalledWith('closed');
    expect(onRow).not.toHaveBeenCalled();
    await click([...document.querySelectorAll('td')].find((td) => td.textContent === 'Ann'));
    expect(onRow).toHaveBeenCalledTimes(1);
  });

  it('keeps letters typed in it from running page shortcuts', async () => {
    const j = vi.fn();
    function Page() {
      useHotkeys({ j });
      return <Controlled onPick={() => {}} />;
    }
    await render(<Page />);
    const press = (el: Element) => act(async () => void el.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true })));
    await press(document.body);
    expect(j).toHaveBeenCalledTimes(1);
    await openDropdown(dropdown('Status'));
    await press(document.querySelector('[role="option"]')!);
    await press(dropdown('Status')!);
    expect(j).toHaveBeenCalledTimes(1);
  });
});
