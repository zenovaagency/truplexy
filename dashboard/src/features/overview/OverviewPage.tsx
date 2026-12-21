import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ArrowRight,
  ArrowUpRight,
  Coins,
  Gauge,
  Inbox,
  MessageSquareReply,
  MessagesSquare,
  ScrollText,
  Sparkles,
  Ticket,
  Timer,
  Zap,
} from 'lucide-react';
import { useMe } from '@/lib/api/endpoints/account';
import { useBilling } from '@/lib/api/endpoints/billing';
import { useAudit, useMembers, useTenant } from '@/lib/api/endpoints/business';
import { useSupportStats, useUsageSummary } from '@/lib/api/endpoints/stats';
import { useRecentTickets } from '@/lib/api/endpoints/tickets';
import { describeAudit } from '@/lib/audit';
import { hasNoPlan, planUsage } from '@/lib/billing';
import { cn } from '@/lib/cn';
import {
  dayRange,
  formatCompact,
  formatCurrency,
  formatDate,
  formatDuration,
  formatMs,
  formatNumber,
  formatPercent,
  formatRelative,
  previousRange,
} from '@/lib/format';
import { useScopeCtx } from '@/lib/session/scope-context';
import { useStoredState } from '@/hooks';
import { Avatar, Button, Card, DataTable, EmptyState, ErrorState, Page, PageHeader, Segmented, Skeleton, SkeletonRows } from '@/components/ui';
import { BarList, Legend, TrendChart, type Series } from '@/components/charts';
import { compareStat, StatCard } from '@/components/domain/StatCard';
import { TicketStatusBadge } from '@/components/domain/badges';

type Days = '7' | '30' | '90';
type Metric = 'requests' | 'total_tokens' | 'estimated_cost';

const SUPPORT_SERIES: Series[] = [
  { key: 'conversations', label: 'Conversations', slot: 1 },
  { key: 'tickets_created', label: 'Tickets opened', slot: 2 },
  { key: 'tickets_closed', label: 'Tickets closed', slot: 3 },
];

const METRIC: Record<Metric, { label: string; format: (n: number) => string }> = {
  requests: { label: 'Requests', format: formatNumber },
  total_tokens: { label: 'Tokens', format: formatCompact },
  estimated_cost: { label: 'Cost', format: formatCurrency },
};

/** Monthly limits reset on the 1st, UTC. */
function nextMonthStart() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString();
}

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Working late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function OverviewPage() {
  const { bots, businessName, bot, can, href, seesTokens } = useScopeCtx();
  const me = useMe();
  const [days, setDays] = useStoredState<Days>('truplexy.overview.days', '30');
  const [statsScope, setStatsScope] = useState<'bot' | 'business'>('bot');
  const [metric, setMetric] = useState<Metric>('requests');
  const range = useMemo(() => dayRange(Number(days)), [days]);
  const prevRange = useMemo(() => previousRange(range), [range]);

  const usage = useUsageSummary(range);
  const support = useSupportStats(range, statsScope);
  const prevSupport = useSupportStats(prevRange, statsScope);
  const tenant = useTenant();
  // Customers don't see tokens, but still learn when the AI has paused.
  const billing = useBilling(!seesTokens && can('usage.read')).data;

  const s = support.data;
  // A placeholder still holds the last range's previous period, which would compare the wrong days.
  const p = prevSupport.isPlaceholderData ? undefined : prevSupport.data;
  const u = usage.data;
  const t = tenant.data;
  const firstName = me.data?.user.name?.split(' ')[0];

  const vs = `vs previous ${days} days`;
  const replyTime = s?.ai_reply_time;
  // Durations come in seconds; AI replies take a few, so they read better in ms or s.
  const ms = (seconds: number | null | undefined) => (seconds == null ? undefined : seconds * 1000);
  const plan = t ? planUsage(t, seesTokens) : undefined;
  const aiPaused = !seesTokens && Boolean(billing?.ai_paused);
  // Tokens and cost are for platform admins; a business sees requests only.
  const shown: Metric = seesTokens ? metric : 'requests';

  return (
    <Page>
      <PageHeader
        eyebrow={businessName}
        title={
          <>
            {greeting()}
            {firstName ? `, ${firstName}` : ''}
          </>
        }
        description={`How ${bot.name} is doing, and what needs your team.`}
        actions={
          <>
            {bots.length > 1 && (
              <Segmented
                label="Stats scope"
                value={statsScope}
                onChange={setStatsScope}
                options={[
                  { value: 'bot', label: 'This bot' },
                  { value: 'business', label: 'All bots' },
                ]}
              />
            )}
            <Segmented
              label="Date range"
              value={days}
              onChange={setDays}
              options={[
                { value: '7', label: '7d' },
                { value: '30', label: '30d' },
                { value: '90', label: '90d' },
              ]}
            />
          </>
        }
      />

      {support.isError && !s ? (
        <Card>
          <ErrorState error={support.error} onRetry={() => support.refetch()} />
        </Card>
      ) : (
        <div className={cn('grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4 transition-opacity', support.isPlaceholderData && 'opacity-60')}>
          <StatCard
            label="Conversations"
            icon={<MessagesSquare />}
            loading={!s}
            value={formatNumber(s?.conversations.total)}
            delta={compareStat(s?.conversations.total, p?.conversations.total, { better: 'none', title: vs })}
            sub={s && `${formatNumber(s.conversations.handed_off)} handed to a person · ${formatNumber(s.conversations.escalated)} escalated`}
          />
          <StatCard
            label="Resolved by AI"
            icon={<Sparkles />}
            loading={!s}
            value={formatPercent(s?.conversations.deflection_rate)}
            delta={compareStat(s?.conversations.deflection_rate, p?.conversations.deflection_rate, { kind: 'points', title: vs })}
            sub={s && `${formatNumber(s.conversations.ai_only)} answered without a person`}
            info="Share of conversations the assistant answered at least once and handled alone: no handoff to your team, no takeover and no reply from a person."
          />
          <StatCard
            label="AI replies"
            icon={<MessageSquareReply />}
            loading={!s}
            value={formatNumber(s?.ai_replies?.total)}
            delta={compareStat(s?.ai_replies?.total, p?.ai_replies?.total, { better: 'none', title: vs })}
            sub={s?.ai_replies && `${s.ai_replies.per_conversation.toFixed(1)} per conversation`}
            info="Replies the assistant wrote in the conversations started in this period."
          />
          <StatCard
            label="AI reply time"
            icon={<Zap />}
            loading={!s}
            value={formatMs(replyTime?.count ? ms(replyTime.avg_seconds) : undefined)}
            delta={compareStat(replyTime?.count ? replyTime.avg_seconds : undefined, p?.ai_reply_time?.count ? p.ai_reply_time.avg_seconds : undefined, { better: 'down', title: vs })}
            sub={replyTime?.count ? `Median ${formatMs(ms(replyTime.median_seconds))} · 90% within ${formatMs(ms(replyTime.p90_seconds))}` : undefined}
            info="How long the assistant takes to write a reply, from the customer's message to the answer."
          />
        </div>
      )}

      <div className="grid gap-4 min-[1440px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card
          title="AI usage"
          description={
            u
              ? seesTokens
                ? `${formatNumber(u.requests)} requests · ${formatCompact(u.total_tokens)} tokens · ${formatCurrency(u.estimated_cost)} · ${formatMs(u.avg_latency_ms)} average latency`
                : `${formatNumber(u.requests)} requests · ${formatMs(u.avg_latency_ms)} average latency`
              : 'AI requests for this bot, per day.'
          }
          actions={
            seesTokens && (
              <Segmented
                size="xs"
                label="Metric"
                value={metric}
                onChange={setMetric}
                options={(Object.keys(METRIC) as Metric[]).map((k) => ({ value: k, label: METRIC[k].label }))}
              />
            )
          }
        >
          {u ? (
            <TrendChart data={u.by_day} series={[{ key: shown, label: METRIC[shown].label, slot: 1 }]} kind="bar" format={METRIC[shown].format} height={300} />
          ) : usage.isError ? (
            <ErrorState compact error={usage.error} onRetry={() => usage.refetch()} />
          ) : (
            <Skeleton className="h-[300px]" />
          )}
        </Card>

        <Card title="At a glance" description="Your team's queue and this month's plan.">
          {s && t ? (
            <ul className="grid gap-2.5 lg:max-[1439.98px]:grid-cols-2">
              <GlanceRow
                tile="tile-blue"
                icon={<Inbox />}
                title="Open tickets"
                sub={`${formatNumber(s.backlog.unassigned)} unassigned`}
                label="Now"
                value={formatNumber(s.backlog.total)}
                to={can('tickets.read') ? href('tickets') : undefined}
              />
              <GlanceRow
                tile="tile-yellow"
                icon={<Ticket />}
                title="Tickets opened"
                sub={`${formatNumber(s.tickets.closed)} closed in this period`}
                label={`${days} days`}
                value={formatNumber(s.tickets.created)}
                to={can('tickets.read') ? href('tickets') : undefined}
              />
              <GlanceRow
                tile="tile-green"
                icon={<Timer />}
                title="Time to close"
                sub={`Median · ${formatPercent(s.tickets.reopen_rate)} reopened`}
                label="Median"
                value={formatDuration(s.resolution.median_seconds)}
              />
              {seesTokens && (
                <GlanceRow
                  tile="tile-violet"
                  icon={<Coins />}
                  title="Cost per AI resolution"
                  sub={`${formatCurrency(s.cost.total)} in this period`}
                  label="Average"
                  value={formatCurrency(s.cost.per_ai_resolved)}
                />
              )}
              <GlanceRow
                tile="tile-pink"
                icon={<Gauge />}
                title="Plan usage"
                tone={hasNoPlan(t.plan) || aiPaused || (plan && plan.share >= 1) ? 'danger' : plan && plan.share >= 0.9 ? 'warn' : undefined}
                sub={
                  hasNoPlan(t.plan)
                    ? "No plan, so your bots don't reply"
                    : aiPaused
                      ? "This month's AI usage is used up"
                      : plan
                        ? `${formatCompact(plan.used)} of ${formatCompact(plan.limit)} ${plan.unit} · resets ${formatDate(nextMonthStart(), { month: 'short', day: 'numeric', timeZone: 'UTC' })}`
                        : `No monthly limit on the ${t.plan} plan`
                }
                label="This month"
                value={hasNoPlan(t.plan) ? 'Off' : aiPaused ? 'Paused' : plan ? formatPercent(plan.share) : 'Unlimited'}
                to={can('members.read') ? href('settings/plan') : undefined}
              />
            </ul>
          ) : (
            <SkeletonRows rows={4} className="[&>*]:h-16 [&>*]:rounded-2xl" />
          )}
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Conversations and tickets" description="Per day, in UTC." actions={<Legend series={SUPPORT_SERIES} />}>
          {s ? <TrendChart data={s.by_day} series={SUPPORT_SERIES} height={260} /> : <Skeleton className="h-[260px]" />}
        </Card>
        <Card title="Answer quality" description={u ? `${formatNumber(u.rag.requests)} answers used the knowledge base.` : undefined}>
          {u ? (
            <ul className="grid gap-3.5 text-[0.8125rem]">
              {[
                { label: 'No answer found', v: u.rag.no_answer_rate, bad: true },
                { label: 'Handed to a person', v: u.rag.handoff_rate, bad: true },
                { label: 'Asked to clarify', v: u.rag.clarification_rate },
                { label: 'Served from cache', v: u.rag.cache_hit_rate },
                { label: 'Degraded retrieval', v: u.rag.degraded_rate, bad: true },
              ].map((r) => (
                <li key={r.label} className="grid gap-1.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-ink-muted">{r.label}</span>
                    <span className={cn('text-xs font-semibold tabular-nums', r.bad && r.v > 0.15 ? 'text-warn' : 'text-ink')}>{formatPercent(r.v, 1)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface">
                    <div className="h-full rounded-full bg-[var(--chart-1)]" style={{ width: `${Math.max(1, r.v * 100)}%` }} />
                  </div>
                </li>
              ))}
              <li className="flex justify-between pt-1 text-xs text-ink-faint">
                <span>Retrieval, average</span>
                <span className="tabular-nums text-ink">{formatMs(u.rag.avg_retrieval_ms)}</span>
              </li>
            </ul>
          ) : (
            <SkeletonRows rows={4} />
          )}
        </Card>
      </div>

      <div className={cn('grid gap-4', [seesTokens, true, can('audit.read')].filter(Boolean).length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2')}>
        {seesTokens && (
          <Card title="Models" description="Requests per model.">
            {u ? (
              <BarList
                items={u.by_model.map((m) => ({ key: m.model, label: m.model.split('/').pop()!, value: m.requests, hint: formatCurrency(m.estimated_cost) }))}
              />
            ) : (
              <SkeletonRows rows={3} />
            )}
          </Card>
        )}
        <Card
          title="Tool calls"
          description={u ? `${formatNumber(u.tool_calls.total)} calls · ${formatNumber(u.tool_calls.errors)} errors · ${formatMs(u.tool_calls.avg_latency_ms)} average` : undefined}
        >
          {u ? (
            <BarList
              empty="No tool calls in this period."
              items={u.tool_calls.by_tool.map((tc) => ({
                key: tc.name,
                label: <span className="text-xs">{tc.name}</span>,
                value: tc.calls,
                hint: tc.errors ? `${tc.errors} err` : undefined,
              }))}
            />
          ) : (
            <SkeletonRows rows={3} />
          )}
        </Card>
        {can('audit.read') && <RecentActivity />}
      </div>

      {can('tickets.read') && <RecentTickets />}
    </Page>
  );
}

/** A white row with a pastel icon tile, as in the reference's lists: what it is, then its figure, then a way in. */
function GlanceRow({
  tile,
  icon,
  title,
  sub,
  label,
  value,
  to,
  tone,
}: {
  tile: string;
  icon: ReactNode;
  title: string;
  sub: string;
  label: string;
  value: string;
  to?: string;
  tone?: 'warn' | 'danger';
}) {
  return (
    <li className="panel-row flex items-center gap-3 p-3 pr-3.5">
      <span className={cn('tile size-11 [&_svg]:size-[18px]', tile)}>{icon}</span>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className="truncate text-[0.875rem] font-semibold text-ink">{title}</p>
        <p className="truncate text-xs text-ink-faint">{sub}</p>
      </div>
      <div className="hidden shrink-0 items-baseline gap-2 sm:flex">
        <span className="text-xs text-ink-faint">{label}</span>
        <span className={cn('text-[0.9375rem] font-semibold tabular-nums text-ink', tone === 'warn' && 'text-warn', tone === 'danger' && 'text-danger')}>{value}</span>
      </div>
      <span className={cn('text-[0.9375rem] font-semibold tabular-nums text-ink sm:hidden', tone === 'warn' && 'text-warn', tone === 'danger' && 'text-danger')}>{value}</span>
      {to ? (
        <Link to={to} className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-muted transition-colors hover:bg-btn hover:text-btn-ink" aria-label={`Open ${title.toLowerCase()}`}>
          <ArrowUpRight className="size-4" />
        </Link>
      ) : (
        <span className="size-8 shrink-0" aria-hidden />
      )}
    </li>
  );
}

function RecentTickets() {
  const { href } = useScopeCtx();
  const nav = useNavigate();
  const q = useRecentTickets(8);
  return (
    <Card
      title="Recent tickets"
      flush
      actions={
        <Button asChild variant="accent" size="sm">
          <Link to={href('tickets')}>
            All tickets <ArrowRight />
          </Link>
        </Button>
      }
    >
      {q.isPending ? (
        <SkeletonRows rows={5} className="px-6 pb-6" />
      ) : q.isError ? (
        <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <DataTable
          rows={q.data}
          getKey={(t) => t.id}
          onRowClick={(t) => nav(href(`tickets/${t.id}`))}
          empty={<EmptyState compact icon={<Inbox />} title="No tickets yet" description="When customers need a person, their tickets show up here." />}
          className="pb-2"
          card={(t) => (
            <div className="flex items-center gap-3">
              <div className="grid min-w-0 flex-1 gap-0.5">
                <p className="truncate text-[0.8125rem] font-semibold text-ink">{t.subject}</p>
                <p className="truncate text-xs text-ink-faint">
                  {t.assignee_name ?? 'Unassigned'} · {formatRelative(t.updated_at)}
                </p>
              </div>
              <TicketStatusBadge status={t.status} />
            </div>
          )}
          columns={[
            {
              key: 'subject',
              header: 'Ticket',
              cell: (t) => (
                <Link to={href(`tickets/${t.id}`)} className="grid min-w-0 max-w-[340px] gap-0.5">
                  <span className="truncate font-semibold text-ink">{t.subject}</span>
                  {t.needs_reply ? <span className="text-xs font-medium text-[#e5531a] dark:text-[#ff8a5c]">Needs reply</span> : t.escalated ? <span className="text-xs font-medium text-danger">Escalated</span> : null}
                </Link>
              ),
            },
            {
              key: 'updated',
              header: 'Updated',
              cell: (t) => (
                <span className="whitespace-nowrap">
                  <span className="text-ink">{formatDate(t.updated_at, { month: 'short', day: 'numeric', year: 'numeric' })}</span>{' '}
                  <span className="text-ink-faint">{formatDate(t.updated_at, { hour: 'numeric', minute: '2-digit' })}</span>
                </span>
              ),
            },
            {
              key: 'assignee',
              header: 'Assignee',
              cell: (t) => (t.assignee_name ? <span className="text-ink">{t.assignee_name}</span> : <span className="text-ink-faint">Unassigned</span>),
            },
            {
              key: 'channel',
              header: 'Channel',
              hideBelowLg: true,
              cell: (t) => <span className="text-ink-faint">{t.channel_name ?? (t.channel === 'playground' ? 'Playground' : 'API')}</span>,
            },
            { key: 'priority', header: 'Priority', hideBelowLg: true, cell: (t) => <span className="capitalize text-ink-faint">{t.priority}</span> },
            { key: 'status', header: 'Status', align: 'right', cell: (t) => <TicketStatusBadge status={t.status} /> },
          ]}
        />
      )}
    </Card>
  );
}

function RecentActivity() {
  const { href } = useScopeCtx();
  const q = useAudit();
  const members = useMembers();
  const nameOf = (id: string) => members.data?.find((m) => m.user_id === id)?.name;
  return (
    <Card
      title="Team activity"
      flush
      actions={
        <Button asChild size="sm">
          <Link to={href('logs')}>
            Full log <ArrowRight />
          </Link>
        </Button>
      }
    >
      {q.isPending ? (
        <SkeletonRows rows={5} className="p-4" />
      ) : q.isError ? (
        <ErrorState compact error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data.length ? (
        <EmptyState compact icon={<ScrollText />} title="No activity yet" />
      ) : (
        <ul className="grid gap-1 px-3 pb-3">
          {q.data.slice(0, 5).map((e) => {
            const d = describeAudit(e, nameOf);
            const actor = e.actor === 'service' ? 'Admin key' : (nameOf(e.actor) ?? e.actor_email ?? 'Someone');
            return (
              <li key={e.id} className="flex items-start gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-surface/70">
                <Avatar name={actor} email={e.actor_email} size={26} className="mt-0.5" />
                <p className="min-w-0 flex-1 text-[0.8125rem] text-ink-muted">
                  <span className="font-semibold text-ink">{actor}</span> {d.verb}
                  {d.target && <span className="font-semibold text-ink"> {d.target}</span>}
                  {d.extra}
                  <span className="block text-xs text-ink-faint">{formatRelative(e.created_at)}</span>
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
