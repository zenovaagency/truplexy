import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  GraduationCap,
  Hand,
  Link2,
  Lock,
  MoreHorizontal,
  PanelRight,
  Pencil,
  RefreshCw,
  Send,
  Sparkles,
  StickyNote,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { hasCode, isApiError } from '@/lib/api/client';
import { useChannelIcon } from '@/lib/api/endpoints/channels';
import { ChannelBadge } from '@/components/domain/ChannelBadge';
import { useCustomer } from '@/lib/api/endpoints/customers';
import { contactOf, customerLabel } from '@/lib/customers';
import { useLearnFromTicket } from '@/lib/api/endpoints/knowledge';
import { useDeleteTicket, useReplyToTicket, useSuggestReply, useSummarizeTicket, useTicket, useUpdateTicket } from '@/lib/api/endpoints/tickets';
import type { SuggestedReply, TicketDetail as TDetail, TicketMessage, TicketPatch, TicketReply, TicketStatus } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { formatCurrency, formatDate, formatDateTime, formatNumber, formatRelative, formatTime, pluralize } from '@/lib/format';
import { notifyInfo, notifySuccess, notifyWarning } from '@/lib/notify';
import type { ImageRefresher } from '@/lib/images/refresh';
import { useImageRefresher } from '@/lib/images/useImageRefresher';
import { MessageImages } from '@/components/domain/MessageImages';
import { ProductCards } from '@/components/domain/ProductCards';
import { shareUrl, useScopeCtx } from '@/lib/session/scope-context';
import { useCopy, useMediaQuery } from '@/hooks';
import {
  Avatar,
  Badge,
  Button,
  CopyButton,
  DescList,
  EmptyState,
  ErrorState,
  Input,
  MOD,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Segmented,
  Select,
  Sheet,
  Skeleton,
  Switch,
  Tip,
  useConfirm,
} from '@/components/ui';
import { TICKET_STATUS, TICKET_STATUSES } from '@/components/domain/badges';
import { contextText, isContextOnly } from './background';
import { AssigneePicker, EscalatedBadge, sourceLabel } from './shared';
import { CATEGORY_OPTIONS } from '@/components/domain/support';
import { OpenQueryLink } from '@/features/queries/CustomerQueries';
import { AssistantAvatar } from '@/components/layout/Brand';

/** Platforms the API sends team replies to itself, by channel type. */
const DELIVERY_PLATFORM: Record<string, string> = { whatsapp: 'WhatsApp', messenger: 'Messenger', instagram: 'Instagram' };

type Item = { kind: 'message'; at: string; m: TicketMessage } | { kind: 'note' | 'reply'; at: string; r: TicketReply };

export function TicketDetail({ id, backHref }: { id: string; backHref?: string }) {
  const q = useTicket(id);
  // A picture's link lasts an hour: when one stops loading, the ticket is reloaded once for a fresh one.
  const refresher = useImageRefresher(() => q.refetch());
  const wide = useMediaQuery('(min-width: 1600px)');
  // Where the details don't fit beside the conversation, a button opens them as a sheet.
  const [sheet, setSheet] = useState(false);

  if (q.isPending) {
    return (
      <div className="grid gap-4 p-6">
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-16 w-1/2" />
        <Skeleton className="ml-auto h-16 w-1/2" />
        <Skeleton className="h-16 w-2/5" />
      </div>
    );
  }
  if (q.isError)
    return (
      <ErrorState
        error={q.error}
        onRetry={() => q.refetch()}
        className="h-full"
        notFound={{
          title: "This ticket doesn't exist",
          description: 'It may have been deleted, or it belongs to another business.',
          back: { to: backHref ?? '/tickets', label: 'Back to tickets' },
        }}
      />
    );
  const t = q.data;

  return (
    <div className={cn('flex flex-col', backHref ? 'min-h-[calc(100dvh-var(--topbar-h))]' : 'h-full')}>
      <Header ticket={t} backHref={backHref} onDetails={wide ? undefined : () => setSheet(true)} />
      <div className={cn('grid min-h-0 flex-1', wide && 'grid-cols-[minmax(0,1fr)_300px]')}>
        <div className="flex min-h-0 flex-col">
          <Transcript ticket={t} refresher={refresher} />
          <Composer ticket={t} />
        </div>
        {wide && (
          <aside aria-label="Ticket details" className="overflow-y-auto border-l border-line/70 p-5">
            <Properties ticket={t} />
          </aside>
        )}
      </div>
      {!wide && (
        <Sheet open={sheet} onOpenChange={setSheet} title="Ticket details" width="sm">
          <Properties ticket={t} />
        </Sheet>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

/** Who the ticket is from, by name, leading to their page. */
function CustomerLink({ id }: { id: string }) {
  const { can, href } = useScopeCtx();
  const c = useCustomer(id, can('customers.read')).data;
  if (!c) return null;
  return (
    <Link to={href(`customers/${c.id}`)} className="inline-flex max-w-[200px] items-center gap-1.5 text-[0.8125rem] font-medium text-ink hover:underline">
      <Avatar name={c.name} email={contactOf(c, 'email')} src={c.avatar_url} size={20} />
      <span className="truncate">{customerLabel(c)}</span>
    </Link>
  );
}

function Header({ ticket: t, backHref, onDetails }: { ticket: TDetail; backHref?: string; onDetails?: () => void }) {
  const { can, href, scope } = useScopeCtx();
  const update = useUpdateTicket();
  const del = useDeleteTicket();
  const confirm = useConfirm();
  const nav = useNavigate();
  const { copy } = useCopy();
  const [editing, setEditing] = useState(false);
  const [subject, setSubject] = useState(t.subject);
  const writable = can('tickets.write');
  const learn = useLearnFromTicket();
  // The bot learns from what a person told the customer.
  const answered = t.messages.some((m) => m.author === 'agent' && m.content.trim());
  const trainable = can('knowledge.write') && Boolean(t.conversation_id);

  const handBack = () => update.mutate({ id: t.id, patch: { escalated: false } }, { onSuccess: () => notifySuccess('Handed back to the assistant') });
  const canHandBack = writable && Boolean(t.conversation_id) && t.status !== 'closed' && t.escalated;

  const train = () => {
    // The menu that started it is gone, so a toast shows that it is still working.
    const working = toast.loading('Drafting an article from this ticket…');
    // The promise, not mutate's callbacks: those are dropped when someone moves on to another ticket meanwhile.
    void learn
      .mutateAsync(t.id)
      .then(
        () =>
          toast.success('Draft article ready', {
            description: 'Review it under Knowledge base → Suggested. The bot uses it once you add it.',
            action: { label: 'Review', onClick: () => nav(href('knowledge/suggestions')) },
          }),
        (e: unknown) => {
          if (hasCode(e, 'NOTHING_TO_LEARN')) notifyInfo('Nothing to learn here', "This answer only applies to this customer, so there's nothing to add to the knowledge base.");
          if (hasCode(e, 'SUGGESTION_HANDLED')) notifyInfo('Already learned', "This ticket's answer is already in the knowledge base.");
          if (hasCode(e, 'ALREADY_COVERED') && isApiError(e)) {
            // The knowledge base, or a draft waiting for review, already says this: nothing new to add.
            const doc = e.documentId;
            toast.info('Already in the knowledge base', {
              description: e.message,
              action: doc
                ? { label: 'Open it', onClick: () => nav(href(`knowledge?doc=${doc}`)) }
                : e.suggestionId
                  ? { label: 'Review', onClick: () => nav(href('knowledge/suggestions')) }
                  : undefined,
            });
          }
        },
      )
      .finally(() => toast.dismiss(working));
  };

  const saveSubject = () => {
    const s = subject.trim();
    setEditing(false);
    if (s && s !== t.subject) update.mutate({ id: t.id, patch: { subject: s } });
    else setSubject(t.subject);
  };

  const remove = () =>
    confirm({
      title: 'Delete this ticket?',
      description: t.escalated
        ? 'Its replies and notes are deleted, and the conversation goes back to the assistant. The conversation keeps its messages.'
        : 'Its replies and notes are deleted. The conversation keeps its messages.',
      confirmLabel: 'Delete ticket',
      tone: 'danger',
      onConfirm: () => del.mutateAsync(t.id).then(() => nav(href('tickets'))),
    });

  return (
    <header className="grid gap-2.5 border-b border-line/70 px-4 py-3.5 sm:px-5">
      <div className="flex items-start gap-2">
        {backHref && (
          <Button asChild icon variant="quiet" aria-label="Back to tickets" className="-ml-1.5">
            <Link to={backHref}>
              <ArrowLeft />
            </Link>
          </Button>
        )}
        <div className="min-w-0 flex-1 self-center">
          {editing ? (
            <Input
              value={subject}
              autoFocus
              onChange={(e) => setSubject(e.target.value.slice(0, 200))}
              onBlur={saveSubject}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveSubject();
                if (e.key === 'Escape') {
                  setSubject(t.subject);
                  setEditing(false);
                }
              }}
              aria-label="Subject"
            />
          ) : (
            <h2 className="group flex items-start gap-1.5 text-base font-bold leading-snug text-ink">
              <span className="min-w-0 break-words">{t.subject}</span>
              {writable && (
                <button type="button" onClick={() => setEditing(true)} className="mt-0.5 shrink-0 text-ink-faint opacity-0 transition-opacity hover:text-ink group-hover:opacity-100 focus-visible:opacity-100 [@media(pointer:coarse)]:min-h-0 [@media(pointer:coarse)]:opacity-100" aria-label="Edit subject">
                  <Pencil className="size-3.5" />
                </button>
              )}
            </h2>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {canHandBack && (
            <Tip content="Let the assistant reply again">
              <Button size="xs" variant="ghost" loading={update.isPending && update.variables?.patch.escalated !== undefined} onClick={handBack} leading={<Undo2 />} className="hidden sm:inline-flex">
                Hand back
              </Button>
            </Tip>
          )}
          {onDetails && (
            <Tip content="Details">
              <Button icon size="xs" variant="quiet" onClick={onDetails} aria-label="Ticket details">
                <PanelRight />
              </Button>
            </Tip>
          )}
          <Menu>
            <MenuTrigger asChild>
              <Button icon size="xs" variant="quiet" aria-label="More actions">
                <MoreHorizontal />
              </Button>
            </MenuTrigger>
            <MenuContent>
              <MenuItem onSelect={() => void copy(shareUrl(scope, `tickets/${t.id}`)).then(() => notifySuccess('Link copied'))}>
                <Link2 /> Copy link
              </MenuItem>
              <MenuItem onSelect={() => void copy(t.id).then(() => notifySuccess('Ticket ID copied'))}>
                <Check /> Copy ticket ID
              </MenuItem>
              {canHandBack && (
                <MenuItem className="sm:hidden" onSelect={handBack}>
                  <Undo2 /> Hand back to the assistant
                </MenuItem>
              )}
              {trainable && (
                <MenuItem className="max-w-[260px] items-start data-[disabled]:opacity-100" disabled={!answered || learn.isPending} onSelect={train}>
                  <GraduationCap className="mt-0.5" />
                  <span className="grid gap-0.5">
                    <span className={cn(!answered && 'text-ink-faint')}>Train bot</span>
                    <span className="text-[0.7rem] font-normal leading-snug text-ink-muted">
                      {answered ? "Draft an article from your team's answer. You review it first." : 'Reply to the customer first. The bot learns from your answers.'}
                    </span>
                  </span>
                </MenuItem>
              )}
              {can('tickets.delete') && (
                <>
                  <MenuSeparator />
                  <MenuItem danger onSelect={() => void remove()}>
                    <Trash2 /> Delete ticket
                  </MenuItem>
                </>
              )}
            </MenuContent>
          </Menu>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        {t.customer_id && <CustomerLink id={t.customer_id} />}
        <Select
          size="sm"
          aria-label="Status"
          className="h-[30px] w-auto px-3"
          value={t.status}
          disabled={!writable}
          onChange={(e) => update.mutate({ id: t.id, patch: { status: e.target.value as TicketStatus } })}
          options={TICKET_STATUSES.map((s) => ({ value: s, label: TICKET_STATUS[s].label }))}
        />
        <AssigneePicker
          className="input-sm h-[30px] w-auto max-w-[200px] px-2.5"
          value={t.assignee_user_id}
          name={t.assignee_name}
          disabled={!writable}
          onChange={(v) => update.mutate({ id: t.id, patch: { assignee_user_id: v } })}
        />
        <EscalatedBadge ticket={t} detailed />
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date(Date.now() - 86400_000);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return formatDate(iso, { weekday: 'short', month: 'short', day: 'numeric' });
}

/**
 * What a run of messages has in common: consecutive items with the same key share one name-and-time line.
 * Without a key an item stands alone.
 */
function runKey(it: Item, seesTokens: boolean): string | undefined {
  if (it.kind !== 'message') return it.kind === 'reply' ? `agent|${it.r.author}|` : undefined;
  const { m } = it;
  if (m.error || m.author === 'system') return undefined;
  if (m.author === 'customer') return isContextOnly(m.content) ? undefined : 'customer';
  // Each reply has its own model and cost to show.
  if (m.author === 'assistant') return seesTokens ? undefined : 'assistant';
  return `agent|${m.agent ?? 'Team'}|${m.via ?? ''}`;
}

/** Whether `b` carries on `a`'s run. An hour's silence ends it, so a long wait still shows in the times. */
function sameRun(a: Item | undefined, b: Item | undefined, seesTokens: boolean) {
  if (!a || !b) return false;
  const key = runKey(a, seesTokens);
  return (
    key !== undefined &&
    key === runKey(b, seesTokens) &&
    new Date(a.at).toDateString() === new Date(b.at).toDateString() &&
    new Date(b.at).getTime() - new Date(a.at).getTime() < 3_600_000
  );
}

export function Transcript({ ticket: t, refresher }: { ticket: TDetail; refresher: ImageRefresher }) {
  const { seesTokens } = useScopeCtx();
  const ref = useRef<HTMLDivElement>(null);
  const items = useMemo<Item[]>(() => {
    const out: Item[] = t.messages.map((m) => ({ kind: 'message', at: m.created_at, m }));
    // Replies with a message_id are already in the conversation; notes and stand-alone replies are not.
    for (const r of t.replies) if (r.kind === 'note' || !r.message_id) out.push({ kind: r.kind, at: r.created_at, r });
    return out.sort((a, b) => a.at.localeCompare(b.at));
  }, [t.messages, t.replies]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [items.length]);

  return (
    <div ref={ref} className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
      {!items.length ? (
        <EmptyState compact icon={<StickyNote />} title="No messages yet" description="This ticket has no conversation. Add a note or a reply below." />
      ) : (
        <div className="mx-auto flex max-w-[760px] flex-col">
          {items.map((it, i) => {
            const prev = items[i - 1];
            const joined = sameRun(prev, it, seesTokens);
            const last = !sameRun(it, items[i + 1], seesTokens);
            const newDay = !prev || new Date(prev.at).toDateString() !== new Date(it.at).toDateString();
            return (
              <Fragment key={it.kind === 'message' ? it.m.id : it.r.id}>
                {newDay && (
                  <p className={cn('text-center text-xs font-medium text-ink-faint', prev && 'mt-6')}>{dayLabel(it.at)}</p>
                )}
                <div className={joined ? 'mt-1' : 'mt-4'} title={last ? undefined : formatTime(it.at)}>
                  {it.kind === 'message' ? <MessageBubble m={it.m} refresher={refresher} meta={last} /> : <ReplyBubble r={it.r} meta={last} />}
                </div>
              </Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Bullet lines ("- " or "• ") as a list; anything else as plain text. */
function SummaryText({ text }: { text: string }) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const bullet = /^[-•*]\s+/;
  if (!lines.length || !lines.every((l) => bullet.test(l))) return <p className="whitespace-pre-line">{text}</p>;
  return (
    <ul className="grid list-disc gap-1 pl-4 marker:text-ink-faint">
      {lines.map((l, i) => (
        <li key={i}>{l.replace(bullet, '')}</li>
      ))}
    </ul>
  );
}

function SummarySection({ ticket: t }: { ticket: TDetail }) {
  const { can } = useScopeCtx();
  const summarize = useSummarizeTicket();
  const [open, setOpen] = useState(true);
  const writable = can('tickets.write');
  const generate = () => summarize.mutate(t.id);

  if (!t.summary) {
    return (
      <section className="grid gap-3" aria-label="AI summary">
        <p className={cn(SECTION_LABEL, 'flex items-center gap-1.5')}>
          <Sparkles className="size-3 text-accent" /> AI summary
        </p>
        <div className="grid gap-2.5 rounded-[12px] border border-line bg-surface-2/60 p-3 text-[0.8125rem] text-ink-muted">
          Catch up quickly with a short AI summary of this conversation and your team's notes.
          {writable && (
            <Button size="xs" variant="soft" className="w-full" leading={<Sparkles />} loading={summarize.isPending} onClick={generate}>
              Generate summary
            </Button>
          )}
        </div>
      </section>
    );
  }

  const latest = [t.last_customer_at, t.last_agent_at].filter(Boolean).sort().at(-1);
  const stale = Boolean(latest && t.summary_at && latest > t.summary_at);

  return (
    <section className="grid gap-3" aria-label="AI summary">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className={cn(SECTION_LABEL, 'flex min-w-0 flex-1 items-center gap-1.5 text-left hover:text-ink')}
          aria-expanded={open}
        >
          <Sparkles className="size-3 shrink-0 text-accent" />
          AI summary
          {t.summary_at && <span className="truncate">· {formatRelative(t.summary_at)}</span>}
          <ChevronDown className={cn('size-3.5 shrink-0 transition-transform', !open && '-rotate-90')} />
        </button>
        {writable && (
          <Tip content="Regenerate summary">
            <Button icon size="xs" variant="quiet" loading={summarize.isPending} onClick={generate} aria-label="Regenerate summary">
              <RefreshCw />
            </Button>
          </Tip>
        )}
      </div>
      {open && (
        <div className="grid gap-2 rounded-[12px] border border-line bg-surface-2/60 p-3 text-[0.8125rem] text-ink">
          <SummaryText text={t.summary} />
          {stale && <p className="text-[0.7rem] font-medium text-warn">New messages since this summary</p>}
          <p className="text-[0.7rem] text-ink-faint">Billed like an AI reply.</p>
        </div>
      )}
    </section>
  );
}

function Meta({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return <p className={cn('flex items-center gap-1.5 px-1 text-[0.7rem] text-ink-faint', right && 'justify-end')}>{children}</p>;
}

/** `meta` is off for all but the last message of a run. */
function MessageBubble({ m, refresher, meta }: { m: TicketMessage; refresher: ImageRefresher; meta: boolean }) {
  if (m.author === 'customer' && isContextOnly(m.content)) {
    // Background an integration gave the assistant: the customer never wrote it.
    return (
      <details className="rounded-[10px] border border-dashed border-line px-3 py-2 text-[0.75rem] text-ink-faint" data-testid="context-note">
        <summary className="cursor-pointer select-none font-medium">Background for the assistant · {formatTime(m.created_at)}</summary>
        <p className="mt-1.5 whitespace-pre-wrap break-words">{contextText(m.content)}</p>
      </details>
    );
  }
  if (m.author === 'customer') {
    return (
      <div className="flex flex-col items-start gap-1">
        {m.attachments?.length ? <MessageImages images={m.attachments} refresher={refresher} /> : null}
        {/* A message may be pictures alone: no empty text bubble then. */}
        {(m.content || !m.attachments?.length) && <div className="bubble bubble-customer">{m.content}</div>}
        {meta && <Meta>Customer · {formatTime(m.created_at)}</Meta>}
      </div>
    );
  }
  if (m.author === 'system') {
    // The conversation changed hands: a line in the transcript, not a bubble.
    return (
      <div role="status" className="flex items-center gap-3 py-1 text-[0.7rem] text-ink-faint">
        <span className="h-px flex-1 bg-line" aria-hidden />
        <span className="max-w-[80%] text-center">
          {m.content} · {formatTime(m.created_at)}
        </span>
        <span className="h-px flex-1 bg-line" aria-hidden />
      </div>
    );
  }
  if (m.author === 'agent') {
    return (
      <div className="flex flex-col items-end gap-1">
        <div className="bubble bubble-agent">{m.content}</div>
        {meta && (
          <Meta right>
            {m.agent ?? 'Team'}
            {m.via === 'api' && <Badge tone="outline" className="px-1.5 py-0 text-[0.65rem]">via platform</Badge>} · {formatTime(m.created_at)}
          </Meta>
        )}
      </div>
    );
  }
  return <AssistantBubble m={m} meta={meta} />;
}

/** An assistant reply. Only platform admins see which model wrote it and what it cost. */
function AssistantBubble({ m, meta }: { m: TicketMessage; meta: boolean }) {
  const { seesTokens } = useScopeCtx();
  return (
    <div className="flex flex-col items-end gap-1">
      <div className={cn('bubble bubble-ai', m.error && 'border-danger/40 bg-danger-soft')}>{m.content || <span className="italic text-ink-faint">No reply</span>}</div>
      <ProductCards products={m.products} align="end" />
      {m.error && <p className="px-1 text-[0.7rem] font-medium text-danger">{m.error}</p>}
      {meta && (
        <Meta right>
          <AssistantAvatar size={14} /> Assistant
          {seesTokens && m.model && <span>{m.model.split('/').pop()}</span>}
          {seesTokens && m.usage && <span>· {formatCurrency(m.usage.cost)}</span>}
          <span>· {formatTime(m.created_at)}</span>
        </Meta>
      )}
    </div>
  );
}

function ReplyBubble({ r, meta }: { r: TicketReply; meta: boolean }) {
  if (r.kind === 'note') {
    return (
      <div className="flex flex-col gap-1">
        <div className="bubble bubble-note">
          <p className="mb-1 flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-wide text-warn">
            <Lock className="size-3" /> Internal note · {r.author}
          </p>
          {r.content}
        </div>
        <Meta>{formatTime(r.created_at)} · only your team sees this</Meta>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="bubble bubble-agent">{r.content}</div>
      {meta && (
        <Meta right>
          {r.author} · {formatTime(r.created_at)}
        </Meta>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function Composer({ ticket: t }: { ticket: TDetail }) {
  const { can } = useScopeCtx();
  const reply = useReplyToTicket();
  const update = useUpdateTicket();
  const suggest = useSuggestReply();
  const [kind, setKind] = useState<'reply' | 'note'>('reply');
  const [text, setText] = useState('');
  // The AI draft's knowledge base articles while its text is in the box, and the hint that steers the next draft.
  const [sources, setSources] = useState<SuggestedReply['sources'] | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [hint, setHint] = useState('');
  const area = useRef<HTMLTextAreaElement>(null);
  const hintInput = useRef<HTMLInputElement>(null);
  const draftKey = `truplexy.draft.${t.id}`;
  // A draft that arrives after switching tickets belongs to the old one.
  const current = useRef(t.id);
  current.current = t.id;
  // The last AI draft as it arrived: replacing it untouched needs no Undo.
  const lastDraft = useRef('');

  // Drafts survive switching tickets.
  useEffect(() => {
    try {
      setText(sessionStorage.getItem(draftKey) ?? '');
    } catch {
      /* ignore */
    }
    setSources(null);
    setHint('');
    setHintOpen(false);
  }, [draftKey]);
  useEffect(() => {
    if (!text.trim()) setSources(null);
  }, [text]);
  useEffect(() => {
    try {
      if (text) sessionStorage.setItem(draftKey, text);
      else sessionStorage.removeItem(draftKey);
    } catch {
      /* ignore */
    }
  }, [text, draftKey]);

  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(240, el.scrollHeight)}px`;
  }, [text, t.escalated, t.status, kind]);

  // While the assistant is still answering, a reply waits for the take-over;
  // notes don't.
  const aiActive = Boolean(t.conversation_id) && !t.escalated && t.status !== 'closed';
  const locked = aiActive && kind === 'reply';
  // AI drafts are for the person answering: once taken over, or with no assistant to take over from.
  const canSuggest = kind === 'reply' && !locked && Boolean(t.conversation_id) && t.status !== 'closed';

  // Taking over hands the cursor to the reply box.
  const wasLocked = useRef(locked);
  useEffect(() => {
    if (wasLocked.current && !locked) area.current?.focus();
    wasLocked.current = locked;
  }, [locked]);

  if (!can('tickets.write')) {
    return (
      <div className="flex items-center gap-2 border-t border-line bg-surface px-5 py-4 text-[0.8125rem] text-ink-muted">
        <Lock className="size-4 text-ink-faint" /> Your role can read tickets but not reply to them.
      </div>
    );
  }

  const send = (status?: TicketStatus) => {
    const content = text.trim();
    if (!content || locked) return;
    reply.mutate(
      { id: t.id, content, kind, status },
      {
        onSuccess: ({ delivery }) => {
          setText('');
          setSources(null);
          // A ticket from WhatsApp, Messenger or Instagram: the reply is saved, but the platform may not have taken it.
          if (delivery && delivery.status !== 'sent') {
            const where = DELIVERY_PLATFORM[t.channel_type ?? ''] ?? 'WhatsApp';
            notifyWarning(
              delivery.status === 'window_closed' ? `Reply saved, but not sent on ${where}` : `Reply saved, but ${where} didn't take it`,
              delivery.message ?? (delivery.status === 'window_closed' ? `${where} only allows replies within 24 hours of the customer's last message.` : undefined),
            );
          }
          else notifySuccess(kind === 'note' ? 'Note added' : status === 'closed' ? 'Reply sent and ticket closed' : 'Reply sent');
        },
      },
    );
  };

  const draft = () => {
    if (!canSuggest || suggest.isPending) return;
    const id = t.id;
    const before = text;
    suggest.mutate(
      { id, instructions: hint.trim() || undefined },
      {
        onSuccess: (d) => {
          if (current.current !== id) return;
          const content = d.content.slice(0, 8000);
          setText(content);
          setSources(d.sources);
          const replaced = before.trim() && before !== content && before !== lastDraft.current;
          lastDraft.current = content;
          requestAnimationFrame(() => {
            const el = area.current;
            if (!el) return;
            el.focus();
            el.setSelectionRange(el.value.length, el.value.length);
          });
          // The person's own words are one click away.
          if (replaced) {
            toast('The AI draft replaced your text', {
              action: {
                label: 'Undo',
                onClick: () => {
                  if (current.current !== id) return;
                  setText(before);
                  setSources(null);
                },
              },
            });
          }
        },
      },
    );
  };
  const busy = suggest.isPending;

  return (
    <div className="border-t border-line/70 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-5">
      <div className="mx-auto grid max-w-[760px] gap-2.5">
        {locked && (
          <div className="flex items-center gap-3 rounded-[14px] bg-hover py-2 pl-3.5 pr-2 text-[0.8125rem] text-ink-muted">
            <p className="flex-1">The assistant is replying. When you take over, the customer sees that you joined.</p>
            <Button size="xs" variant="accent" leading={<Hand />} loading={update.isPending} onClick={() => update.mutate({ id: t.id, patch: { escalated: true } })}>
              Take over
            </Button>
          </div>
        )}
        <div className={cn('overflow-hidden rounded-[14px] border bg-surface transition-colors focus-within:ring-[3px]', kind === 'note' ? 'border-warn/40 bg-warn-soft/40 focus-within:ring-warn/15' : 'border-line focus-within:border-brand focus-within:ring-brand/15')}>
          <textarea
            ref={area}
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 8000))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                send();
              }
            }}
            rows={locked ? 1 : 2}
            disabled={locked || busy}
            aria-busy={busy || undefined}
            placeholder={
              kind === 'note'
                ? 'Write an internal note. Customers never see it.'
                : locked
                  ? 'Take over the conversation to reply to the customer.'
                  : busy
                    ? 'Drafting a reply…'
                    : 'Write a reply to the customer…'
            }
            className="block w-full resize-none bg-transparent px-3.5 py-3 text-[0.875rem] text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed disabled:opacity-60"
            aria-label={kind === 'note' ? 'Internal note' : 'Reply'}
          />
          {canSuggest && sources && sources.length > 0 && (
            <p className="truncate px-3.5 pb-2 text-[0.7rem] text-ink-faint" data-testid="draft-sources">
              <Sparkles className="mr-1 inline size-3 align-[-2px]" aria-hidden />
              Drafted from{' '}
              {sources.map((s, i) => (
                <Fragment key={`${s.title}-${i}`}>
                  {i > 0 && ', '}
                  {s.url ? (
                    <a href={s.url} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-2 hover:text-ink">
                      {s.title}
                    </a>
                  ) : (
                    s.title
                  )}
                </Fragment>
              ))}
            </p>
          )}
          {canSuggest && hintOpen && (
            <div className="flex items-center gap-2 border-t border-line/70 px-2 py-2">
              <Input
                ref={hintInput}
                size="sm"
                value={hint}
                maxLength={500}
                onChange={(e) => setHint(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    draft();
                  }
                  if (e.key === 'Escape') setHintOpen(false);
                }}
                placeholder="Hint for the AI, e.g. offer a refund, keep it short"
                aria-label="Hint for the AI draft"
                className="min-w-0 flex-1"
              />
              <Button size="xs" icon variant="quiet" aria-label="Close hint" onClick={() => setHintOpen(false)}>
                <X />
              </Button>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 px-2 pb-2 sm:flex-nowrap">
            <Segmented
              size="xs"
              label="Message type"
              value={kind}
              onChange={setKind}
              options={[
                { value: 'reply', label: 'Reply' },
                { value: 'note', label: <span className="flex items-center gap-1"><StickyNote className="size-3" /> Note</span> },
              ]}
            />
            {canSuggest && (
              <div className="flex items-center gap-1">
                <Tip content="Drafts a reply from this conversation, your notes and the knowledge base. Nothing is sent until you press Send. Billed like an AI reply.">
                  <Button size="xs" variant="soft" leading={sources ? <RefreshCw /> : <Sparkles />} loading={busy} onClick={draft}>
                    {sources ? 'Regenerate' : 'Suggest reply'}
                  </Button>
                </Tip>
                {!hintOpen && (
                  <Button
                    size="xs"
                    variant="quiet"
                    onClick={() => {
                      setHintOpen(true);
                      requestAnimationFrame(() => hintInput.current?.focus());
                    }}
                  >
                    Add hint
                  </Button>
                )}
              </div>
            )}
            {text.length > 7000 && <span className="ml-auto text-[0.7rem] text-ink-faint tabular-nums">{`${text.length}/8000`}</span>}
            <div className={cn('flex shrink-0', text.length <= 7000 && 'ml-auto')}>
              <Tip content={`${MOD} + Enter`}>
                <Button size="xs" variant="accent" className="rounded-r-none" loading={reply.isPending} disabled={locked || busy || !text.trim()} onClick={() => send()} leading={<Send />}>
                  {kind === 'note' ? 'Add note' : 'Send'}
                </Button>
              </Tip>
              <Menu>
                <MenuTrigger asChild>
                  <Button size="xs" icon variant="accent" className="rounded-l-none border-l border-l-white/25" disabled={locked || busy || !text.trim() || reply.isPending} aria-label="Send and set status">
                    <ChevronDown />
                  </Button>
                </MenuTrigger>
                <MenuContent>
                  <MenuItem onSelect={() => send('closed')}>Send and close</MenuItem>
                </MenuContent>
              </Menu>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const SECTION_LABEL = 'text-xs font-medium text-ink-faint';

/** Who the ticket is from. Shown to anyone who can read customers; a deleted customer shows by ID. */
function CustomerSection({ id }: { id: string }) {
  const { can, href } = useScopeCtx();
  const readable = can('customers.read');
  const q = useCustomer(id, readable);
  if (!readable) return null;
  const c = q.data;
  return (
    <section className="grid gap-3">
      <p className={SECTION_LABEL}>Customer</p>
      {q.isPending ? (
        <Skeleton className="h-12 rounded-[12px]" />
      ) : c ? (
        <div className="flex items-center gap-3 rounded-[12px] border border-line bg-surface-2/60 p-3">
          <Avatar name={c.name} email={contactOf(c, 'email')} src={c.avatar_url} size={32} />
          <div className="grid min-w-0 flex-1">
            <Link to={href(`customers/${c.id}`)} className="truncate text-[0.8125rem] font-semibold text-ink hover:underline">
              {customerLabel(c)}
            </Link>
            {c.name && contactOf(c, 'email') && (
              <a href={`mailto:${contactOf(c, 'email')}`} className="truncate text-xs text-ink-faint hover:underline">
                {contactOf(c, 'email')}
              </a>
            )}
            {contactOf(c, 'phone') && <span className="truncate text-xs text-ink-faint">{contactOf(c, 'phone')}</span>}
          </div>
          <Link to={href(`tickets?view=all&customer=${c.id}`)} className="whitespace-nowrap text-xs font-semibold text-accent hover:underline">
            {pluralize(c.tickets, 'ticket')}
          </Link>
        </div>
      ) : (
        <p className="text-[0.8125rem] text-ink-faint">This customer was deleted.</p>
      )}
    </section>
  );
}

function Properties({ ticket: t }: { ticket: TDetail }) {
  const { can, seesTokens } = useScopeCtx();
  const update = useUpdateTicket();
  const iconOf = useChannelIcon();
  const writable = can('tickets.write');
  const patch = (p: TicketPatch) => update.mutate({ id: t.id, patch: p });
  const closed = t.status === 'closed';
  return (
    <div className="grid gap-6">
      {t.customer_id && <CustomerSection id={t.customer_id} />}
      {t.conversation_id && (t.summary || t.escalated) && <SummarySection ticket={t} />}
      <DescList
        items={[
          { label: 'Category', value: CATEGORY_OPTIONS.find((o) => o.value === t.category)?.label ?? t.category, hidden: !t.category },
          {
            label: 'Channel',
            value: t.channel_id || t.channel_name ? <ChannelBadge name={t.channel_name ?? t.channel_id ?? ''} icon={iconOf(t.channel_type)} className="max-w-full" /> : sourceLabel(t),
          },
          { label: 'Assigned by', value: `An integration: ${t.assignee}`, hidden: !t.assignee || Boolean(t.assignee_user_id) },
        ]}
      />
      {!closed && (
        <Switch
          checked={t.keep_open ?? false}
          disabled={!writable || update.isPending}
          onCheckedChange={(v) => patch({ keep_open: v })}
          label="Keep open"
          description={
            t.keep_open
              ? "It won't close on its own, however long it's quiet."
              : t.auto_close_at
                ? `Closes on its own ${formatRelative(t.auto_close_at)} if nothing happens.`
                : "It doesn't close on its own now: no inactivity time is set."
          }
        />
      )}
      <OpenQueryLink customerId={t.customer_id} conversationId={t.conversation_id} ticketId={t.id} />

      <details className="group border-t border-line/70 pt-4">
        <summary className={cn(SECTION_LABEL, 'flex list-none items-center justify-between hover:text-ink [&::-webkit-details-marker]:hidden')}>
          More details
          <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
        </summary>
        <DescList
          className="mt-4"
          items={[
            { label: 'Opened by', value: t.source === 'customer' ? 'The customer' : 'Your team' },
            { label: 'Created', value: formatDateTime(t.created_at) },
            { label: 'First response', value: t.first_response_at ? formatDateTime(t.first_response_at) : <span className="text-warn">Not yet</span> },
            { label: 'Customer wrote', value: formatRelative(t.last_customer_at), hidden: !t.last_customer_at },
            { label: 'Team replied', value: formatRelative(t.last_agent_at), hidden: !t.last_agent_at },
            { label: 'Taken over', value: formatRelative(t.escalated_at), hidden: !t.escalated || !t.escalated_at },
            { label: 'Closed', value: formatRelative(t.closed_at), hidden: !t.closed_at || Boolean(t.auto_closed_at) },
            { label: 'Closed on its own', value: formatRelative(t.auto_closed_at), hidden: !t.auto_closed_at },
            { label: 'Reopened', value: pluralize(t.reopen_count, 'time'), hidden: !t.reopen_count },
            // The channel above already says it when there is none to name.
            { label: 'Source', value: sourceLabel(t), hidden: !t.channel_id && !t.channel_name },
            { label: 'AI replies', value: formatNumber(t.usage?.replies ?? 0) },
            { label: 'Tokens', value: formatNumber(t.usage?.total_tokens ?? 0), hidden: !seesTokens },
            { label: 'AI cost', value: formatCurrency(t.usage?.cost ?? 0), hidden: !seesTokens },
            { label: 'Conversation ID', value: <IdValue value={t.conversation_id ?? ''} label="Copy conversation ID" />, hidden: !t.conversation_id },
            { label: 'Ticket ID', value: <IdValue value={t.id} label="Copy ticket ID" /> },
          ]}
        />
      </details>
    </div>
  );
}

function IdValue({ value, label }: { value: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className="truncate text-xs" title={value}>{value}</span>
      <CopyButton value={value} label={label} />
    </span>
  );
}
