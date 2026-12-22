import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowLeft, ChevronDown, Hand, Lock, MoreHorizontal, PanelRight, Plus, Search, Send, Filter, Sparkles, StickyNote, Undo2, UserRound } from 'lucide-react';
import ChannelIcon from '@/components/ui/ChannelIcon';
import { channel } from '@/data/channels';
import { COUNTS, ME } from '@/data/dashboard-demo';
import { INBOX, type InboxThread, type Msg } from '@/data/demo';
import { cn } from '@/lib/utils';
import { Avatar, Count, PageHead, Pills, Status } from './ui';

type View = 'needs_reply' | 'open' | 'mine' | 'escalated' | 'all';

const isOpen = (t: InboxThread) => t.ticketStatus === 'open';

const VIEWS: { id: View; label: string; count?: boolean; match: (t: InboxThread) => boolean }[] = [
  { id: 'needs_reply', label: 'Needs reply', count: true, match: (t) => isOpen(t) && t.needsReply },
  { id: 'open', label: 'Open', match: isOpen },
  { id: 'mine', label: 'Mine', count: true, match: (t) => isOpen(t) && t.assignee === ME },
  { id: 'escalated', label: 'Escalated', count: true, match: (t) => isOpen(t) && Boolean(t.escalation) },
  { id: 'all', label: 'All', match: () => true },
];

/**
 * The dashboard's Tickets page: the queue and one conversation. This page works:
 * pick a view, search, and open a ticket with a click, the arrow keys or J and K.
 * Where the card is narrow the conversation replaces the list, with a way back.
 */
export function TicketsView() {
  const [view, setView] = useState<View>('open');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('daniel');
  // Narrow cards only: the conversation is showing instead of the list.
  const [reading, setReading] = useState(false);
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const heading = useRef<HTMLParagraphElement>(null);

  const rows = useMemo(() => {
    const { match } = VIEWS.find((v) => v.id === view)!;
    const q = query.trim().toLowerCase();
    return INBOX.filter((t) => match(t) && (!q || `${t.subject} ${t.name}`.toLowerCase().includes(q)));
  }, [view, query]);
  const selected = INBOX.find((t) => t.id === selectedId)!;

  const open = (id: string) => {
    setSelectedId(id);
    setReading(true);
    // Where the conversation replaced the list, the pressed row is gone: move focus to the subject.
    requestAnimationFrame(() => {
      if (!rowRefs.current[id]?.offsetParent) heading.current?.focus({ preventScroll: true });
    });
  };

  const back = () => {
    setReading(false);
    requestAnimationFrame(() => rowRefs.current[selectedId]?.focus({ preventScroll: true }));
  };

  const onRowKey = (e: KeyboardEvent, i: number) => {
    const key = e.key.toLowerCase();
    const step = key === 'arrowdown' || key === 'j' ? 1 : key === 'arrowup' || key === 'k' ? -1 : 0;
    if (!step || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    const t = rows[(i + step + rows.length) % rows.length];
    if (!t) return;
    setSelectedId(t.id);
    rowRefs.current[t.id]?.focus();
  };

  return (
    <div className="d-page">
      <div className={cn(reading && 'hidden @[800px]:block')}>
        <PageHead
          title="Tickets"
          aside={
            <span className="hidden whitespace-nowrap text-xs text-ink-faint @[480px]:inline">
              {COUNTS.open} open · {COUNTS.unassigned} unassigned
            </span>
          }
        >
          <span className="d-btn ghost">
            <Hand /> Handoffs <Count n={COUNTS.handoffs} className="bg-btn text-white" />
          </span>
          <span className="d-btn hidden @[760px]:inline-flex">
            <Plus /> New ticket
          </span>
        </PageHead>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 @[800px]:grid-cols-[320px_minmax(0,1fr)]">
        <div className={cn('d-panel min-h-0 flex-col', reading ? 'hidden @[800px]:flex' : 'flex')}>
          <div className="grid flex-none gap-2 px-2.5 pb-1.5 pt-2.5">
            <div className="flex items-center gap-1">
              <label className="d-field">
                <Search size={15} aria-hidden="true" />
                <span className="sr-only">Search the sample tickets</span>
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search subject or name" />
              </label>
              <span className="grid size-8 flex-none place-items-center text-ink-muted" aria-hidden="true">
                <Filter size={15} />
              </span>
            </div>
            <div role="group" aria-label="Ticket view" className="d-scroll flex items-center justify-between overflow-x-auto">
              {VIEWS.map((v) => {
                const on = v.id === view;
                return (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setView(v.id)}
                    className={cn(
                      'inline-flex h-8 flex-none items-center gap-1 whitespace-nowrap rounded-full px-[5px] @[340px]:px-[7px] @[800px]:h-7 text-xs font-medium transition-colors duration-200 focus-visible:-outline-offset-2',
                      on ? 'bg-[var(--d-selected)] text-ink' : 'text-ink-muted hover:bg-[var(--d-hover)] hover:text-ink',
                    )}
                  >
                    {v.label}
                    {v.count && <span className="font-normal tabular-nums text-ink-faint">{INBOX.filter(v.match).length}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <ul className="d-scroll grid min-h-0 flex-1 content-start gap-0.5 overflow-y-auto px-1.5 pb-2" aria-label="Tickets">
            {rows.length === 0 && (
              <li className="px-5 py-12 text-center">
                <p className="text-[0.875rem] font-semibold text-ink">{query ? 'No tickets match' : 'No tickets here'}</p>
                <p className="mt-1 text-xs text-ink-faint">{query ? 'Try a different search.' : 'Pick another view to see more.'}</p>
              </li>
            )}
            {rows.map((t, i) => (
              <li key={t.id}>
                <button
                  ref={(el) => {
                    rowRefs.current[t.id] = el;
                  }}
                  type="button"
                  aria-current={t.id === selectedId ? 'true' : undefined}
                  onClick={() => open(t.id)}
                  onKeyDown={(e) => onRowKey(e, i)}
                  className={cn('grid w-full gap-1 rounded-[14px] py-2.5 pl-2 pr-3 text-left transition-colors focus-visible:-outline-offset-2', t.id === selectedId ? 'bg-[var(--d-selected)]' : 'hover:bg-[var(--d-hover)]')}
                >
                  <Row t={t} hideEscalated={view === 'escalated'} />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <section aria-label={`Ticket: ${selected.subject}`} className={cn('d-panel min-h-0 min-w-0 flex-col', reading ? 'flex' : 'hidden @[800px]:flex')}>
          <header className="grid flex-none gap-2 border-b border-line/70 px-3.5 py-3 @[900px]:px-5">
            <div className="flex items-start gap-2">
              <button type="button" onClick={back} aria-label="Back to tickets" className="-ml-1.5 grid size-8 flex-none place-items-center rounded-full text-ink-muted hover:bg-[var(--d-hover)] @[800px]:hidden">
                <ArrowLeft size={17} aria-hidden="true" />
              </button>
              <p ref={heading} tabIndex={-1} className="min-w-0 flex-1 self-center break-words text-[0.9375rem] font-bold leading-snug text-ink outline-none">
                {selected.subject}
              </p>
              <div className="flex h-7 flex-none items-center gap-3 text-ink-muted" aria-hidden="true">
                {selected.escalation === 'taken_over' && (
                  <span className="d-btn ghost xs hidden @[900px]:inline-flex">
                    <Undo2 /> Hand back
                  </span>
                )}
                <PanelRight size={15} />
                <MoreHorizontal size={15} />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-ink">
              <span className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium">
                <Avatar name={selected.name} size={20} />
                {selected.name}
              </span>
              <span className="d-select">
                {isOpen(selected) ? 'Open' : 'Closed'}
                <ChevronDown size={12} aria-hidden="true" />
              </span>
              <span className="d-select">
                {selected.assignee ? <Avatar name={selected.assignee} size={16} /> : <UserRound size={12} aria-hidden="true" />}
                {selected.assignee ?? 'Unassigned'}
              </span>
              {selected.escalation && (
                <Status glyph="person" tone="text-[var(--d-danger)]">
                  {selected.escalation === 'taken_over' ? 'Taken over' : 'Waiting for a person'}
                </Status>
              )}
            </div>
          </header>
          <Transcript key={selected.id} t={selected} />
          <Composer t={selected} />
        </section>
      </div>
    </div>
  );
}

/** One ticket in the queue: two lines, and only what sets it apart from its neighbours. */
function Row({ t, hideEscalated }: { t: InboxThread; hideEscalated: boolean }) {
  return (
    <>
      <span className="flex items-center gap-2">
        <span className={cn('size-1.5 flex-none rounded-full', t.needsReply && 'bg-[var(--d-brand)]')} aria-hidden="true" />
        <span className={cn('flex-1 truncate text-[0.8125rem] text-ink', t.needsReply && 'font-semibold')}>
          {t.needsReply && <span className="sr-only">Needs reply: </span>}
          {t.subject}
        </span>
        <span className="flex-none text-xs tabular-nums text-ink-faint">{t.updated}</span>
      </span>
      <span className="flex h-5 items-center gap-2 pl-3.5 text-xs text-ink-faint">
        <span className="d-dots flex flex-1 items-center gap-1.5 overflow-hidden whitespace-nowrap">
          <span className="inline-flex items-center gap-1.5">
            <ChannelIcon id={t.channel} size={13} />
            {channel(t.channel).name}
          </span>
          {t.category && <span>{t.category}</span>}
          {t.escalation && !hideEscalated && <span className="font-medium text-[var(--d-danger)]">Escalated</span>}
          {!isOpen(t) && <span>Closed</span>}
        </span>
        {t.assignee ? (
          <>
            <Avatar name={t.assignee} size={20} />
            <span className="sr-only">Assigned to {t.assignee}</span>
          </>
        ) : (
          <span className="grid size-5 flex-none place-items-center rounded-full border border-dashed border-line-strong">
            <UserRound size={12} aria-hidden="true" />
            <span className="sr-only">Unassigned</span>
          </span>
        )}
      </span>
    </>
  );
}

/** Consecutive messages from one side share a single name-and-time line. */
const sameRun = (a?: Msg, b?: Msg) => Boolean(a && b && !a.note && !b.note && a.from === b.from && a.author === b.author && a.day === b.day);

function Transcript({ t }: { t: InboxThread }) {
  const box = useRef<HTMLDivElement>(null);
  // As in the dashboard, a ticket opens on its newest message.
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, []);
  return (
    // Focusable, so a longer conversation can be scrolled from the keyboard.
    <div ref={box} tabIndex={0} role="region" aria-label="Conversation" className="d-scroll min-h-0 flex-1 overflow-y-auto px-3.5 py-4 @[900px]:px-5">
      <div className="mx-auto flex max-w-[680px] flex-col">
        {t.messages.map((m, i) => {
          const prev = t.messages[i - 1];
          return (
            <Fragment key={i}>
              {m.day !== prev?.day && <p className={cn('text-center text-xs font-medium text-ink-faint', prev && 'mt-5')}>{m.day}</p>}
              <div className={sameRun(prev, m) ? 'mt-1' : 'mt-3.5'}>
                <Message m={m} meta={!sameRun(m, t.messages[i + 1])} />
              </div>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

function Message({ m, meta }: { m: Msg; meta: boolean }) {
  if (m.note) {
    return (
      <div className="flex flex-col gap-1">
        <div className="bubble bubble-note">
          <p className="mb-1 flex items-center gap-1.5 text-[0.6875rem] font-bold uppercase tracking-wide text-[var(--d-warn)]">
            <Lock size={12} aria-hidden="true" /> Internal note · {m.author}
          </p>
          {m.text}
        </div>
        <Meta>{m.time} · only your team sees this</Meta>
      </div>
    );
  }
  const customer = m.from === 'customer';
  return (
    <div className={cn('flex flex-col gap-1', customer ? 'items-start' : 'items-end')}>
      <div className={cn('bubble', customer ? 'bubble-customer' : m.from === 'ai' ? 'bubble-ai' : 'bubble-agent')}>{m.text}</div>
      {meta && (
        <Meta>
          {m.from === 'ai' && <img src="/brand/bubbly-avatar.png" alt="" width={14} height={14} className="size-3.5 rounded-full" />}
          {customer ? 'Customer' : m.from === 'ai' ? 'Assistant' : m.author} · {m.time}
        </Meta>
      )}
    </div>
  );
}

function Meta({ children }: { children: ReactNode }) {
  return <p className="flex items-center gap-1.5 px-1 text-[0.6875rem] text-ink-faint">{children}</p>;
}

/** Drawn, not wired. While the assistant is replying, a person has to take over before they can write. */
function Composer({ t }: { t: InboxThread }) {
  const locked = isOpen(t) && t.escalation !== 'taken_over';
  return (
    <div className="flex-none border-t border-line/70 p-3 @[900px]:px-5" aria-hidden="true">
      <div className="mx-auto grid max-w-[680px] gap-2">
        {locked && (
          <div className="flex items-center gap-3 rounded-[14px] bg-[var(--d-hover)] py-1.5 pl-3.5 pr-1.5 text-xs text-ink-muted">
            <p className="flex-1">
              The assistant is replying.
              <span className="hidden @[900px]:inline"> When you take over, the customer sees that you joined.</span>
            </p>
            <span className="d-btn xs">
              <Hand /> Take over
            </span>
          </div>
        )}
        <div className="rounded-[14px] border border-line bg-surface">
          <p className={cn('truncate px-3.5 py-2.5 text-[0.8125rem] text-ink-faint', !locked && 'pb-4', locked && 'opacity-60')}>
            {locked ? 'Take over the conversation to reply to the customer.' : 'Write a reply to the customer…'}
          </p>
          <div className="flex items-center gap-2 px-2 pb-2">
            <Pills small items={[{ label: 'Reply', on: true }, { label: 'Note', icon: <StickyNote /> }]} />
            {!locked && isOpen(t) && (
              <span className="d-btn soft xs hidden @[900px]:inline-flex">
                <Sparkles /> Suggest reply
              </span>
            )}
            <span className="d-btn xs ml-auto opacity-50">
              <Send /> Send
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
