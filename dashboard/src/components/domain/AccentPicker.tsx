import { WIDGET_COLOURS, colourPreset } from '@/lib/widget';

/** The chat widget's colour: dark or light. A colour saved before there were two leaves both unpicked. */
export function AccentPicker({ value, onChange, disabled, describedBy }: { value: string; onChange: (hex: string) => void; disabled?: boolean; describedBy?: string }) {
  const picked = colourPreset(value)?.id;
  return (
    <div role="radiogroup" aria-label="Bubble colour" aria-describedby={describedBy} className="flex flex-wrap items-center gap-2">
      {WIDGET_COLOURS.map((c) => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={picked === c.id}
          disabled={disabled}
          onClick={() => onChange(c.hex)}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface pl-1.5 pr-4 text-[0.8125rem] font-semibold text-ink transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-default disabled:opacity-60 aria-checked:border-ink aria-checked:inset-ring aria-checked:inset-ring-ink"
        >
          <span aria-hidden className="size-7 rounded-full inset-ring inset-ring-black/15 dark:inset-ring-white/20" style={{ backgroundColor: c.hex }} />
          {c.name}
        </button>
      ))}
    </div>
  );
}
