import type { ComponentProps } from 'react';
import { Select as S } from 'radix-ui';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/cn';
import { itemCls, popCls } from './overlay';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectGroup {
  label: string;
  options: SelectOption[];
}

export interface SelectProps extends Omit<ComponentProps<'button'>, 'value' | 'onChange' | 'children' | 'type'> {
  value: string;
  /** Called with the shape of a native change event, as the other fields are. */
  onChange?: (e: { target: { value: string } }) => void;
  options: (SelectOption | SelectGroup)[];
  /** A first option with an empty value, e.g. "Any status": what shows when nothing is picked, and the way back to it. */
  placeholder?: string;
  size?: 'sm' | 'md';
}

/** Radix keeps "" for "nothing picked" and refuses it as an option, so an empty option travels under this name. */
const EMPTY = '__empty__';
const toItem = (v: string) => (v === '' ? EMPTY : v);
const fromItem = (v: string) => (v === EMPTY ? '' : v);

const isGroup = (o: SelectOption | SelectGroup): o is SelectGroup => 'options' in o;

/** A dropdown that picks one option: arrow keys, typing to find, and Escape all work as in a native select. */
export function Select({ value, onChange, options, placeholder, size, className, disabled, ...rest }: SelectProps) {
  const all: (SelectOption | SelectGroup)[] = placeholder === undefined ? options : [{ value: '', label: placeholder }, ...options];
  const flat = all.flatMap((o) => (isGroup(o) ? o.options : [o]));
  const current = flat.find((o) => o.value === value);
  const widest = flat.reduce((a, o) => (o.label.length > a.length ? o.label : a), '');

  return (
    <S.Root
      value={current ? toItem(value) : ''}
      disabled={disabled}
      onValueChange={(v) => {
        const next = fromItem(v);
        // Inside a form Radix also listens to a hidden native select, which can report values nobody picked.
        if (next !== value && flat.some((o) => o.value === next)) onChange?.({ target: { value: next } });
      }}
    >
      <S.Trigger {...rest} data-value={value} className={cn('input select-trigger', size === 'sm' && 'input-sm', className)}>
        <span className="select-value" data-sizer={widest}>
          <span className={cn('truncate', !current?.value && 'text-ink-muted')}>
            <S.Value placeholder="Choose…">{current?.label}</S.Value>
          </span>
        </span>
        <ChevronDown className="size-4" aria-hidden />
      </S.Trigger>
      <S.Portal>
        <S.Content
          position="popper"
          data-dropdown=""
          sideOffset={6}
          collisionPadding={12}
          // React events bubble to the parent even from a portal; a pick must not count as a click on, say, a table row.
          onClick={(e) => e.stopPropagation()}
          className={cn(popCls, 'max-h-[min(340px,var(--radix-select-content-available-height))] min-w-[max(9rem,var(--radix-select-trigger-width))] overflow-hidden')}
        >
          <S.ScrollUpButton className="grid h-6 place-items-center text-ink-faint">
            <ChevronUp className="size-3.5" />
          </S.ScrollUpButton>
          <S.Viewport className="p-1.5">
            {all.map((o) =>
              isGroup(o) ? (
                <S.Group key={`group:${o.label}`}>
                  <S.Label className="px-2.5 pb-1 pt-2 text-xs font-medium text-ink-faint">{o.label}</S.Label>
                  {o.options.map((x) => (
                    <Item key={x.value} option={x} />
                  ))}
                </S.Group>
              ) : (
                <Item key={o.value} option={o} />
              ),
            )}
          </S.Viewport>
          <S.ScrollDownButton className="grid h-6 place-items-center text-ink-faint">
            <ChevronDown className="size-3.5" />
          </S.ScrollDownButton>
        </S.Content>
      </S.Portal>
    </S.Root>
  );
}

function Item({ option: o }: { option: SelectOption }) {
  return (
    <S.Item value={toItem(o.value)} disabled={o.disabled} data-value={o.value} className={cn(itemCls, 'relative pr-9 data-[state=checked]:bg-surface-2/70 data-[state=checked]:data-[highlighted]:bg-surface-2')}>
      <S.ItemText>{o.label}</S.ItemText>
      <S.ItemIndicator className="absolute right-2.5 [&_svg]:!text-accent">
        <Check />
      </S.ItemIndicator>
    </S.Item>
  );
}
