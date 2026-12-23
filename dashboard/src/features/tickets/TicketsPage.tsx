import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArrowRightLeft, Download, Filter, Hand, Inbox, MessagesSquare, MoreHorizontal, Plus, Search, UserRound, X } from 'lucide-react';
import { useChannelIcon, useChannels } from '@/lib/api/endpoints/channels';
import { useCreateTicket, useHandoffs, usePrefetchTicket, useTickets } from '@/lib/api/endpoints/tickets';
import type { SupportCategory, Ticket, TicketCounts, TicketQuery, TicketStatus, TicketView } from '@/lib/api/types';
import { CATEGORY_LABEL, CATEGORY_SHORT, SUPPORT_CATEGORIES } from '@/lib/support';
import { CATEGORY_OPTIONS, useTeamAssignment } from '@/components/domain/support';
import { cn } from '@/lib/cn';
import { formatDateTime, formatRelative, formatRelativeShort } from '@/lib/format';
import { downloadBlob } from '@/lib/export';
import { notifyError, notifySuccess } from '@/lib/notify';
import { useScopeCtx } from '@/lib/session/scope-context';
import { useDebounce, useHotkeys, useIsDesktop } from '@/hooks';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Count,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Page,
  PageHeader,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Segmented,
  Select,
  SkeletonRows,
  Switch,
} from '@/components/ui';
import { TICKET_STATUS, TICKET_STATUSES } from '@/components/domain/badges';
import { ChannelBadge } from '@/components/domain/ChannelBadge';
import { useCustomer } from '@/lib/api/endpoints/customers';
import { customerLabel } from '@/lib/customers';
import { exportTickets, type TicketExportFormat, type TicketExportProgress } from './export';
import { EscalatedText, sourceLabel, ticketEscalation, useAssignees } from './shared';
import { TicketDetail } from './TicketDetail';

const VIEWS: { value: TicketView; label: string; count: keyof TicketCounts }[] = [
  { value: 'needs_reply', label: 'Needs reply', count: 'needs_reply' },
  { value: 'open', label: 'Open', count: 'open' },
  { value: 'mine', label: 'Mine', count: 'mine' },
  { value: 'escalated', label: 'Escalated', count: 'escalated' },
  { value: 'all', label: 'All', count: 'all' },
];

/** Filters live in the URL, so a filtered queue can be shared and survives reloads. */
function useTicketFilters() {
  const [params, setParams] = useSearchParams();
  // Old links may carry a status the API no longer accepts; drop it rather than show an error.
  const status = params.get('status') as TicketStatus | null;
  // Open, Needs reply, Mine and Escalated only hold open tickets, so a link for closed ones lands on All.
  const filters: TicketQuery = {
    view: (params.get('view') as TicketView) || (status === 'closed' ? 'all' : 'open'),
    status: status && TICKET_STATUSES.includes(status) ? status : undefined,
    assignee: params.get('assignee') || undefined,
    channel: params.get('channel') || undefined,
    customer: params.get('customer') || undefined,
    category: SUPPORT_CATEGORIES.find((c) => c === params.get('category')) as SupportCategory | undefined,
    q: params.get('q') || undefined,
  };
  const set = (patch: Partial<Record<keyof TicketQuery, string | undefined>>) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        for (const [k, v] of Object.entries(patch)) v ? n.set(k, v) : n.delete(k);
        return n;
      },
      { replace: true },
    );
  return { filters, set, params, setParams };
}

export default function TicketsPage() {
  const { ticketId } = useParams();
  const { href, can } = useScopeCtx();
  const nav = useNavigate();
  const isDesktop = useIsDesktop();
  const { filters, set, params, setParams } = useTicketFilters();
  const [search, setSearch] = useState(filters.q ?? '');
  const q = useDebounce(search, 350);
  const assignees = useAssignees();
  const handoffs = useHandoffs();
  const channels = useChannels();
  const iconOf = useChannelIcon();
  const customer = useCustomer(filters.customer, can('customers.read'));
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if ((q || undefined) !== filters.q) set({ q: q || undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const query = useMemo(() => ({ ...filters, q: filters.q }), [filters.view, filters.status, filters.assignee, filters.channel, filters.customer, filters.category, filters.q]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = useTickets(query);
  const prefetch = usePrefetchTicket();
  const tickets = useMemo(() => list.data?.pages.flatMap((p) => p.data) ?? [], [list.data]);
  const counts = list.data?.pages[0]?.counts;
  const qs = params.toString() ? `?${params.toString()}` : '';
  const open = (id: string) => nav(href(`tickets/${id}`) + qs);

  const teamAssignment = useTeamAssignment();
  const chips = [
    filters.status && { key: 'status' as const, label: TICKET_STATUS[filters.status].label },
    filters.assignee && {
      key: 'assignee' as const,
      label: filters.assignee === 'me' ? 'Assigned to me' : filters.assignee === 'none' ? 'Unassigned' : (assignees.find((m) => m.user_id === filters.assignee)?.name ?? 'One assignee'),
    },
    filters.category && { key: 'category' as const, label: CATEGORY_LABEL[filters.category] },
    filters.channel && { key: 'channel' as const, label: filters.channel === 'none' ? 'No channel' : (channels.data?.find((c) => c.id === filters.channel)?.name ?? 'One channel') },
    // Set only by links from a customer: its chip is where it shows and clears.
    filters.customer && { key: 'customer' as const, label: `From ${customer.data ? customerLabel(customer.data) : filters.customer}` },
  ].filter((c) => !!c);
  const extraFilters = chips.length;
  const newOpen = params.get('new') === '1';
  const [exportOpen, setExportOpen] = useState(false);
  // Without search or extra filters, the view's own count is the export's size.
  const viewCount = filters.q || extraFilters ? undefined : counts?.[VIEWS.find((v) => v.value === (filters.view ?? 'open'))?.count ?? 'open'];

  // j / k move through the queue; Esc closes the ticket.
  useHotkeys({
    j: () => step(1),
    k: () => step(-1),
    escape: () => ticketId && nav(href('tickets') + qs),
  });
  function step(d: number) {
    if (!tickets.length) return;
    const i = tickets.findIndex((t) => t.id === ticketId);
    const next = tickets[Math.max(0, Math.min(tickets.length - 1, i + d))];
    if (next) {
      open(next.id);
      listRef.current?.querySelector(`[data-id="${next.id}"]`)?.scrollIntoView({ block: 'nearest' });
    }
  }

  const listPane = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid gap-2.5 px-3 pb-2 pt-3">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
            <Input
              size="sm"
              value={search}
              onChange={(e) => setSearch(e.target.value.slice(0, 200))}
              placeholder="Search subject or ID"
              className="pl-9"
              aria-label="Search tickets"
            />
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <Button size="sm" icon variant={extraFilters ? 'soft' : 'quiet'} aria-label="Filters" title="Filters" className="relative">
                <Filter />
                {extraFilters > 0 && <Count n={extraFilters} tone="accent" className="absolute -right-1 -top-1" />}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="grid w-80 gap-2.5 p-4" aria-label="Filter tickets">
              <FilterRow label="Status">
                <Select size="sm" aria-label="Status" value={filters.status ?? ''} onChange={(e) => set({ status: e.target.value || undefined, ...(e.target.value === 'closed' && filters.view !== 'all' ? { view: 'all' } : {}) })} placeholder="Any status"
                  options={TICKET_STATUSES.map((s) => ({ value: s, label: TICKET_STATUS[s].label }))} />
              </FilterRow>
              <FilterRow label="Assignee">
                <Select size="sm" aria-label="Assignee" value={filters.assignee ?? ''} onChange={(e) => set({ assignee: e.target.value || undefined })} placeholder="Anyone"
                  options={[{ value: 'me', label: 'Assigned to me' }, { value: 'none', label: 'Unassigned' }, ...assignees.map((m) => ({ value: m.user_id, label: m.name }))]} />
              </FilterRow>
              {(teamAssignment || filters.category) && (
                <FilterRow label="Category">
                  <Select size="sm" aria-label="Category" value={filters.category ?? ''} onChange={(e) => set({ category: e.target.value || undefined })} placeholder="Any category" options={CATEGORY_OPTIONS} />
                </FilterRow>
              )}
              {Boolean(channels.data?.length || filters.channel) && (
                <FilterRow label="Channel">
                  <Select size="sm" aria-label="Channel" value={filters.channel ?? ''} onChange={(e) => set({ channel: e.target.value || undefined })} placeholder="Any channel"
                    options={[{ value: 'none', label: 'No channel' }, ...(channels.data ?? []).map((c) => ({ value: c.id, label: `${c.name} · ${c.type_label}` }))]} />
                </FilterRow>
              )}
            </PopoverContent>
          </Popover>
        </div>
        <ViewTabs
          value={filters.view ?? 'open'}
          counts={counts}
          // Closed tickets live in All, so any other view drops a "Closed" status instead of showing nothing.
          onChange={(v) => set({ view: v === 'open' ? undefined : v, ...(v !== 'all' && filters.status === 'closed' ? { status: undefined } : {}) })}
        />
        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 animate-fade-in">
            {chips.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => set({ [c.key]: undefined })}
                aria-label={`Remove filter: ${c.label}`}
                className="group inline-flex h-7 max-w-full items-center gap-1 rounded-full bg-selected pl-2.5 pr-1.5 text-xs font-medium text-ink"
              >
                <span className="truncate">{c.label}</span>
                <X className="size-3 shrink-0 text-ink-faint group-hover:text-ink" />
              </button>
            ))}
            {chips.length > 1 && (
              <button
                type="button"
                className="px-1.5 text-xs font-medium text-ink-faint hover:text-ink"
                onClick={() => set({ status: undefined, assignee: undefined, channel: undefined, customer: undefined, category: undefined })}
              >
                Clear all
              </button>
            )}
          </div>
        )}
      </div>

      <div className={cn('flex-1 overflow-y-auto transition-opacity', list.isPlaceholderData && 'opacity-60')}>
        {list.isPending ? (
          <SkeletonRows rows={8} className="p-3" />
        ) : list.isError ? (
          <ErrorState compact error={list.error} onRetry={() => list.refetch()} />
        ) : !tickets.length ? (
          <EmptyState
            compact
            icon={<Inbox />}
            title={filters.q || extraFilters ? 'No tickets match' : filters.view === 'needs_reply' ? "You're all caught up" : 'No tickets here'}
            description={filters.q || extraFilters ? 'Try another search or clear the filters.' : 'New tickets appear here the moment they open.'}
          />
        ) : (
          <ul ref={listRef} className="grid gap-0.5 px-2 pb-2" role="listbox" aria-label="Tickets">
            {tickets.map((t) => (
              <li key={t.id} data-id={t.id} role="option" aria-selected={t.id === ticketId}>
                <TicketRow
                  ticket={t}
                  to={href(`tickets/${t.id}`) + qs}
                  active={t.id === ticketId}
                  hideEscalated={filters.view === 'escalated'}
                  channelIcon={iconOf(t.channel_type)}
                  onHover={() => void prefetch(t.id)}
                />
              </li>
            ))}
          </ul>
        )}
        {list.hasNextPage && (
          <div className="p-3 pt-1">
            <Button size="xs" variant="quiet" className="w-full" loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
              Load more
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  const headerActions = (
    <>
      <Menu>
        <MenuTrigger asChild>
          <Button icon variant="quiet" aria-label="More">
            <MoreHorizontal />
          </Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem onSelect={() => setExportOpen(true)}>
            <Download /> Export tickets
          </MenuItem>
        </MenuContent>
      </Menu>
      <Button asChild variant="ghost" leading={<Hand />}>
        <Link to={href('tickets/handoffs')}>
          Handoffs <Count n={handoffs.data?.length} tone="accent" />
        </Link>
      </Button>
      {can('tickets.write') && (
        <Button variant="accent" leading={<Plus />} onClick={() => setParams((p) => (p.set('new', '1'), p))}>
          New ticket
        </Button>
      )}
    </>
  );

  const newDialog = (
    <NewTicketDialog
      open={newOpen}
      onOpenChange={(o) => !o && setParams((p) => (p.delete('new'), p), { replace: true })}
      onCreated={(id) => nav(href(`tickets/${id}`))}
    />
  );

  const exportDialog = (
    <ExportDialog open={exportOpen} onOpenChange={setExportOpen} query={query} viewCount={viewCount} allCount={counts?.all} />
  );

  // Phones and tablets: the list, or the ticket full-screen.
  if (!isDesktop) {
    return (
      <>
        {ticketId ? (
          <TicketDetail id={ticketId} backHref={href('tickets') + qs} />
        ) : (
          <Page className="gap-4">
            <PageHeader title="Tickets" actions={headerActions} />
            <div className="panel overflow-hidden">{listPane}</div>
          </Page>
        )}
        {newDialog}
        {exportDialog}
      </>
    );
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-var(--topbar-h))] w-full max-w-[1600px] flex-col gap-4 px-[var(--page-x)] pb-[var(--page-x)] pt-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[1.75rem] font-semibold leading-tight tracking-[-0.025em] text-ink">Tickets</h1>
          {counts && <span className="text-[0.8125rem] text-ink-faint">{counts.open} open · {counts.unassigned} unassigned</span>}
        </div>
        <div className="flex items-center gap-2">{headerActions}</div>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[380px_minmax(0,1fr)] gap-4 min-[1680px]:grid-cols-[400px_minmax(0,1fr)]">
        <div className="panel flex min-h-0 flex-col overflow-hidden">{listPane}</div>
        <div className="panel min-h-0 overflow-hidden">
          {ticketId ? (
            <TicketDetail key={ticketId} id={ticketId} />
          ) : (
            <EmptyState
              className="h-full"
              icon={<MessagesSquare />}
              title="Pick a ticket"
              description={
                <>
                  Press <kbd className="kbd">J</kbd> and <kbd className="kbd">K</kbd> to move through the queue.
                </>
              }
            />
          )}
        </div>
      </div>
      {newDialog}
      {exportDialog}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-3">
      <span className="text-[0.8125rem] text-ink-muted" aria-hidden>{label}</span>
      {children}
    </div>
  );
}

/** The queue's views as quiet text tabs. Counts only where they ask for action (on a phone, where there is
 * room for one, only Needs reply); the open total sits in the header. */
function ViewTabs({ value, counts, onChange }: { value: TicketView; counts?: TicketCounts; onChange: (v: TicketView) => void }) {
  return (
    <div role="radiogroup" aria-label="View" className="flex items-center justify-between">
      {VIEWS.map((v) => {
        const on = v.value === value;
        const n = v.value === 'open' || v.value === 'all' ? undefined : counts?.[v.count];
        return (
          <button
            key={v.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(v.value)}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-1.5 text-xs font-medium transition-colors duration-200 sm:px-2',
              on ? 'bg-selected text-ink' : 'text-ink-muted hover:bg-hover hover:text-ink',
            )}
          >
            {v.label}
            {Boolean(n) && <span className={cn('font-normal text-ink-faint tabular-nums', v.value !== 'needs_reply' && 'max-sm:hidden')} title={String(n)}>{n! > 99 ? '99+' : n}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** One ticket in the queue: two lines, and only what sets it apart from its neighbours. */
function TicketRow({ ticket: t, to, active, hideEscalated, channelIcon, onHover }: {
  ticket: Ticket;
  to: string;
  active: boolean;
  /** In the Escalated view every row is, so saying so adds nothing. */
  hideEscalated: boolean;
  channelIcon?: string;
  onHover: () => void;
}) {
  return (
    <Link to={to} onMouseEnter={onHover} className={cn('grid gap-1 rounded-[14px] py-2.5 pl-2 pr-3 transition-colors', active ? 'bg-selected' : 'hover:bg-hover')}>
      <span className="flex items-center gap-2">
        {/* A dot and bold mean it needs a reply, as in a mail inbox. */}
        <span className={cn('size-1.5 shrink-0 rounded-full', t.needs_reply && 'bg-brand')} aria-hidden />
        <span title={t.subject} className={cn('flex-1 truncate text-[0.8125rem] text-ink', t.needs_reply ? 'font-semibold' : 'font-normal')}>
          {t.needs_reply && <span className="sr-only">Needs reply: </span>}
          {t.subject}
        </span>
        <time dateTime={t.updated_at} title={formatDateTime(t.updated_at)} className="shrink-0 text-xs text-ink-faint tabular-nums">
          {formatRelativeShort(t.updated_at)}
        </time>
      </span>
      <span className="flex h-5 items-center gap-2 pl-3.5 text-xs text-ink-faint">
        <span className="flex flex-1 items-center gap-1.5 overflow-hidden whitespace-nowrap [&>*+*]:before:mr-1.5 [&>*+*]:before:font-normal [&>*+*]:before:text-ink-faint [&>*+*]:before:content-['·']">
          {t.channel_name ? <ChannelBadge name={t.channel_name} icon={channelIcon} /> : <span className="truncate">{sourceLabel(t)}</span>}
          {t.category && t.category !== 'general' && <span className="shrink-0">{CATEGORY_SHORT[t.category]}</span>}
          {!hideEscalated && ticketEscalation(t) && <EscalatedText ticket={t} className="shrink-0" />}
          {t.status === 'closed' && <span className="shrink-0">Closed</span>}
        </span>
        {t.assignee_name ? (
          <span title={`Assigned to ${t.assignee_name}`} className="shrink-0">
            <Avatar name={t.assignee_name} size={20} />
            <span className="sr-only">Assigned to {t.assignee_name}</span>
          </span>
        ) : (
          <span title="Unassigned" className="grid size-5 shrink-0 place-items-center rounded-full border border-dashed border-line-strong">
            <UserRound className="size-3" aria-hidden />
            <span className="sr-only">Unassigned</span>
          </span>
        )}
      </span>
    </Link>
  );
}

/* ------------------------------------------------------------------ */

function NewTicketDialog({ open, onOpenChange, onCreated, conversationId, defaultSubject }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated: (id: string) => void;
  conversationId?: string;
  defaultSubject?: string;
}) {
  const create = useCreateTicket();
  const channels = useChannels(undefined, open && !conversationId);
  const [subject, setSubject] = useState(defaultSubject ?? '');
  const [channel, setChannel] = useState('');
  const [escalated, setEscalated] = useState(Boolean(conversationId));
  const [keepOpen, setKeepOpen] = useState(false);
  useEffect(() => {
    if (open) {
      setSubject(defaultSubject ?? '');
      setChannel('');
      setEscalated(Boolean(conversationId));
      setKeepOpen(false);
    }
  }, [open, defaultSubject, conversationId]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate(
      {
        subject: subject.trim() || undefined,
        conversation_id: conversationId,
        escalated: conversationId ? escalated : undefined,
        channel_id: channel || undefined,
        keep_open: keepOpen || undefined,
      },
      { onSuccess: (t) => (onOpenChange(false), onCreated(t.id)) },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={conversationId ? 'Open a ticket for this conversation' : 'New ticket'}
      description={conversationId ? 'The conversation and its history move into the ticket.' : 'For a case raised outside chat, such as a phone call or email.'}
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="accent" type="submit" form="new-ticket" loading={create.isPending} disabled={!conversationId && !subject.trim()}>
            Create ticket
          </Button>
        </>
      }
    >
      <form id="new-ticket" onSubmit={submit} className="grid gap-4">
        <Field label="Subject" optional={Boolean(conversationId)} hint={conversationId ? "Defaults to the conversation's title." : undefined} aside={`${subject.length}/200`}>
          <Input value={subject} onChange={(e) => setSubject(e.target.value.slice(0, 200))} autoFocus placeholder="What's the case about?" />
        </Field>
        {!conversationId && Boolean(channels.data?.length) && (
          <Field label="Channel" optional hint="Where the customer reached you, if it's one of this bot's channels.">
            <Select value={channel} onChange={(e) => setChannel(e.target.value)} placeholder="No channel" options={(channels.data ?? []).map((c) => ({ value: c.id, label: `${c.name} · ${c.type_label}` }))} />
          </Field>
        )}
        {conversationId && (
          <Switch checked={escalated} onCheckedChange={setEscalated} label="Take over now" description="The assistant stops replying in this conversation until you hand it back." />
        )}
        <Switch checked={keepOpen} onCheckedChange={setKeepOpen} label="Keep open" description="It won't close on its own after a quiet spell; only a person closes it." />
      </form>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */

const isAbort = (e: unknown) => (e as Error)?.name === 'AbortError';

function progressLabel(p: TicketExportProgress) {
  if (p.stage === 'list') return `Finding tickets… ${p.done}`;
  if (p.stage === 'details') return `Reading tickets ${p.done} / ${p.total}`;
  return 'Packing the zip…';
}

function ExportDialog({ open, onOpenChange, query, viewCount, allCount }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  query: TicketQuery;
  viewCount?: number;
  allCount?: number;
}) {
  const { scope, seesTokens } = useScopeCtx();
  const [which, setWhich] = useState<'view' | 'all'>('view');
  const [format, setFormat] = useState<TicketExportFormat>('zip');
  const [progress, setProgress] = useState<TicketExportProgress | null>(null);
  const abort = useRef<AbortController | null>(null);
  const running = Boolean(progress);

  useEffect(() => {
    if (open) setWhich('view');
    // Closing the dialog stops an export that is still running.
    else abort.current?.abort();
  }, [open]);
  useEffect(() => () => abort.current?.abort(), []);

  const run = async () => {
    const ctl = new AbortController();
    abort.current = ctl;
    setProgress({ stage: 'list', done: 0 });
    try {
      const out = await exportTickets(scope, which === 'all' ? { view: 'all' } : query, format, { signal: ctl.signal, onProgress: setProgress, withUsage: seesTokens });
      ctl.signal.throwIfAborted();
      downloadBlob(out.blob, out.filename);
      notifySuccess('Tickets exported', `${out.count} ticket${out.count === 1 ? '' : 's'}.`);
      onOpenChange(false);
    } catch (e) {
      if (!isAbort(e)) notifyError(e, 'Export failed');
    } finally {
      if (abort.current === ctl) abort.current = null;
      setProgress(null);
    }
  };

  const count = (n?: number) => (n === undefined ? '' : ` (${n})`);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Export tickets"
      footer={
        running ? (
          <>
            <span className="mr-auto text-[0.8125rem] text-ink-muted tabular-nums" role="status">{progressLabel(progress!)}</span>
            <Button variant="ghost" onClick={() => abort.current?.abort()}>Cancel</Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button variant="accent" leading={<Download />} onClick={() => void run()}>
              Export
            </Button>
          </>
        )
      }
    >
      <div className="grid gap-4">
        <Field label="Tickets">
          <Segmented
            label="Tickets"
            value={which}
            onChange={setWhich}
            stretch
            options={[
              { value: 'view', label: `This view & filters${count(viewCount)}` },
              { value: 'all', label: `All tickets${count(allCount)}` },
            ]}
          />
        </Field>
        <Field label="Format">
          <Segmented
            label="Format"
            value={format}
            onChange={setFormat}
            stretch
            options={[
              { value: 'zip', label: 'ZIP' },
              { value: 'csv', label: 'CSV' },
            ]}
          />
        </Field>
        <p className="text-[0.8125rem] text-ink-muted">
          {format === 'zip'
            ? 'A spreadsheet of the tickets, every ticket in full as JSON, and a readable transcript of each with its replies and internal notes.'
            : 'One row per ticket: subject, status, assignee, channel and dates. No messages.'}
        </p>
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Handoffs: conversations the assistant flagged for the team.          */
/* ------------------------------------------------------------------ */

export function HandoffsPage() {
  const { href, can } = useScopeCtx();
  const nav = useNavigate();
  const q = useHandoffs();
  const [target, setTarget] = useState<{ id: string; title: string } | null>(null);
  return (
    <Page>
      <PageHeader
        eyebrow={<Link to={href('tickets')} className="hover:text-ink">← Tickets</Link>}
        title="Handoffs"
        description="The assistant keeps replying until someone takes over."
      />
      <Card flush>
        {q.isPending ? (
          <SkeletonRows rows={5} className="p-4" />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : !q.data.length ? (
          <EmptyState icon={<Hand />} title="No handoffs waiting" description="When the assistant decides a customer needs a person, the conversation shows up here." />
        ) : (
          <ul className="divide-y divide-line">
            {q.data.map((h) => (
              <li key={h.conversation_id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <span className="grid size-9 place-items-center rounded-[10px] bg-violet-soft text-violet-ink">
                  <Hand className="size-4" />
                </span>
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <p className="truncate text-[0.875rem] font-semibold text-ink">{h.title}</p>
                  <p className="text-xs text-ink-faint">
                    <Badge tone="outline" className="mr-1.5 px-1.5 py-0 text-[0.68rem]">{h.channel}</Badge>
                    flagged {formatRelative(h.updated_at)} · <span className="">{h.conversation_id.slice(0, 16)}…</span>
                  </p>
                </div>
                {can('tickets.write') && (
                  <Button variant="accent" size="xs" leading={<ArrowRightLeft />} onClick={() => setTarget({ id: h.conversation_id, title: h.title })}>
                    Take over
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <NewTicketDialog
        open={Boolean(target)}
        onOpenChange={(o) => !o && setTarget(null)}
        conversationId={target?.id}
        defaultSubject={target?.title}
        onCreated={(id) => nav(href(`tickets/${id}`))}
      />
    </Page>
  );
}
