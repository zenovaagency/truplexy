import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Hand, MessageCircle, Ticket as TicketIcon, TriangleAlert } from 'lucide-react';
import { api, type Scope } from '@/lib/api/client';
import { useMe } from '@/lib/api/endpoints/account';
import type { Ticket } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { formatRelative } from '@/lib/format';
import { applyEvent, markRead, notificationStore, withSubject, type KnownTicket, type Notification, type NotificationKind } from '@/lib/notifications';
import { qk } from '@/lib/query-keys';
import { useLiveUpdates, type LiveEvent, type LiveStatus } from '@/lib/realtime';
import { useScopeCtx } from '@/lib/session/scope-context';
import { Badge, Button, Dot, EmptyState, Popover, PopoverContent, PopoverTrigger, Tip } from '@/components/ui';

const KIND: Record<NotificationKind, { label: string; icon: ReactNode; tile: string }> = {
  ticket_created: { label: 'New ticket', icon: <TicketIcon />, tile: 'tile-blue' },
  customer_replied: { label: 'Customer replied', icon: <MessageCircle />, tile: 'tile-green' },
  handoff: { label: 'A customer needs a person', icon: <Hand />, tile: 'tile-violet' },
  escalated: { label: 'Ticket escalated', icon: <TriangleAlert />, tile: 'tile-pink' },
};

/**
 * Keeps the bot's live connection open, so tickets refresh the moment customers write, and lists what
 * arrived. It is the only subscriber: a second one would open the same topic twice. Mount it with a key
 * per scope, so another bot starts with its own list.
 */
export function NotificationBell() {
  const { scope, can, href } = useScopeCtx();
  const userId = useMe().data?.user.id ?? 'me';
  const qc = useQueryClient();
  const { pathname } = useLocation();
  const store = useMemo(() => notificationStore(userId, scope), [userId, scope.tenant, scope.bot]);
  const items = useSyncExternalStore(store.subscribe, store.get);
  const [open, setOpen] = useState(false);
  /** Counts arrivals; each new number rings the bell again. */
  const [rings, setRings] = useState(0);

  const viewing = pathname.match(/\/tickets\/([^/]+)$/)?.[1];
  const onScreen = useCallback((n: Notification) => Boolean(viewing) && n.ticketId === viewing && !document.hidden, [viewing]);

  const receive = (e: LiveEvent) => {
    const data = e.payload.data as { ticket?: { id?: string }; ticket_id?: string } | undefined;
    const known = findTicket(qc, scope, data?.ticket?.id ?? data?.ticket_id);
    const before = store.get()[0]?.id;
    store.update((list) => markRead(applyEvent(list, e, known), onScreen));
    const top = store.get()[0];
    if (top && top.id !== before && !top.read) setRings((r) => r + 1);
  };
  // The subscription keeps the first callback it is given, so hand it one that always runs the latest.
  const latest = useRef(receive);
  latest.current = receive;
  const status = useLiveUpdates(useCallback((e: LiveEvent) => latest.current(e), []));

  // Opening a ticket, or coming back to the tab it is open in, reads its notifications.
  useEffect(() => {
    const sync = () => store.update((list) => markRead(list, onScreen));
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [store, onScreen]);

  // Replies to tickets this page never loaded arrive without a subject: look those up when the list opens.
  useEffect(() => {
    if (!open) return;
    const ids = [...new Set(store.get().flatMap((n) => (n.ticketId && !n.subject ? [n.ticketId] : [])))].slice(0, 10);
    for (const id of ids) {
      api<Ticket>(`/tickets/${id}`, { scope }).then(
        (t) => store.update((list) => withSubject(list, id, t.subject)),
        () => {}, // Deleted, or out of reach: the item keeps its general label.
      );
    }
  }, [open, store, scope]);

  if (!can('tickets.read')) return null;
  const unread = items.filter((n) => !n.read).length;
  const newest = items[0];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tip content="Notifications">
        <PopoverTrigger asChild>
          <Button icon variant="quiet" className="relative data-[state=open]:bg-hover" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
            <span key={`ring-${rings}`} className={cn(rings > 0 && 'bell-ring')}>
              <Bell />
            </span>
            {unread > 0 && (
              <span key={`unread-${unread}`} className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] animate-count-pop place-items-center rounded-full bg-danger px-1 text-[0.65rem] font-semibold tabular-nums text-white ring-2 ring-surface dark:text-paper" aria-hidden>
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Button>
        </PopoverTrigger>
      </Tip>
      <span className="sr-only" role="status">
        {rings > 0 && newest ? `${KIND[newest.kind].label}${newest.subject ? `: ${newest.subject}` : ''}` : ''}
      </span>

      <PopoverContent align="end" className="flex max-h-[min(560px,var(--radix-popover-content-available-height))] w-[380px] flex-col overflow-hidden">
        <header className="flex min-h-14 items-center gap-2.5 border-b border-ink/8 py-2 pl-4 pr-2.5">
          <h2 className="text-[0.9375rem] font-semibold text-ink">Notifications</h2>
          <LiveOffBadge status={status} />
          {unread > 0 && (
            <Button size="xs" variant="quiet" className="ml-auto" leading={<CheckCheck />} onClick={() => store.update((list) => markRead(list))}>
              Mark all read
            </Button>
          )}
        </header>
        {items.length ? (
          <ul className="grid min-h-0 flex-1 content-start gap-0.5 overflow-y-auto p-1.5">
            {items.map((n) => (
              <li key={n.id}>
                <Link
                  to={href(n.ticketId ? `tickets/${n.ticketId}` : 'tickets/handoffs')}
                  onClick={() => {
                    store.update((list) => markRead(list, (x) => x.id === n.id));
                    setOpen(false);
                  }}
                  className="flex items-center gap-3 rounded-[12px] p-2.5 transition-colors hover:bg-hover"
                >
                  <span className={cn('tile size-9 [&_svg]:size-4', KIND[n.kind].tile)}>{KIND[n.kind].icon}</span>
                  <span className="grid min-w-0 flex-1">
                    <span className={cn('truncate text-[0.8125rem] text-ink', n.read ? 'font-medium' : 'font-semibold')}>{n.subject ?? KIND[n.kind].label}</span>
                    <span className="truncate text-xs text-ink-faint">
                      {n.subject && `${KIND[n.kind].label} · `}
                      {formatRelative(n.at)}
                    </span>
                  </span>
                  {!n.read && <Dot role="img" aria-label="Unread" className="size-2 text-danger" />}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState compact icon={<Bell />} title="Nothing new" description="New tickets, customer replies and handoffs show up here while the dashboard is open." />
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Says so when nothing new can arrive here. Working normally, or still connecting, needs no badge. */
function LiveOffBadge({ status }: { status: LiveStatus }) {
  if (status === 'live' || status === 'connecting') return null;
  return (
    <Tip content="Live updates aren't available right now. Tickets still refresh every couple of minutes, but nothing new is listed here.">
      <Badge tone="warn" glyph="off" tabIndex={0}>
        Live updates off
      </Badge>
    </Tip>
  );
}

/** A ticket as last loaded by any page: a list, a page of a list, or the ticket itself. */
function findTicket(qc: QueryClient, scope: Scope, id: string | undefined): KnownTicket {
  if (!id) return undefined;
  const isIt = (x: unknown): x is Ticket => typeof x === 'object' && x !== null && (x as Ticket).id === id && typeof (x as Ticket).subject === 'string';
  const search = (x: unknown): Ticket | undefined => {
    if (isIt(x)) return x;
    if (Array.isArray(x)) for (const y of x) if (search(y)) return search(y);
    if (typeof x === 'object' && x !== null) {
      const { data, pages } = x as { data?: unknown; pages?: unknown };
      return (Array.isArray(data) && search(data)) || (Array.isArray(pages) && search(pages)) || undefined;
    }
    return undefined;
  };
  for (const [, data] of qc.getQueriesData({ queryKey: qk.bot(scope, 'tickets') })) {
    const found = search(data);
    if (found) return found;
  }
  return undefined;
}
