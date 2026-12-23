import { ArrowDownRight, ArrowUpRight, Gauge, Inbox, MessageSquareReply, MessagesSquare, Sparkles, Ticket, Timer, Zap, type LucideIcon } from 'lucide-react';
import { BUSINESS, COUNTS, ME, OVERVIEW as O, REPLIES, REQUESTS } from '@/data/dashboard-demo';
import { cn } from '@/lib/utils';
import { PageHead, Pills } from './ui';

/** The dashboard's Overview page, top half: headline numbers, a week of AI usage and what's waiting. */
export function OverviewView() {
  return (
    <div className="d-page">
      <PageHead eyebrow={BUSINESS} title={`Good morning, ${ME.split(' ')[0]}`}>
        <Pills small className="hidden @[480px]:flex" items={[{ label: '7d', on: true }, { label: '30d' }, { label: '90d' }]} />
      </PageHead>

      <div className="grid grid-cols-2 gap-3 @[860px]:grid-cols-4">
        <Stat label="Conversations" icon={MessagesSquare} value={String(O.conversations)} delta="+12%" sub={`${O.handedOff} handed to a person · ${O.escalated} escalated`} />
        <Stat label="Resolved by AI" icon={Sparkles} value={`${O.resolvedByAi}%`} delta="+2.1 pts" good sub={`${O.aiOnly} answered without a person`} />
        <Stat label="AI replies" icon={MessageSquareReply} value={String(O.aiReplies)} delta="+9.4%" sub={`${O.perConversation} per conversation`} />
        <Stat label="AI reply time" icon={Zap} value="3.1 s" delta="−8.0%" good down sub="Median 2.7 s · 90% within 5.9 s" />
      </div>

      <div className="grid gap-3 @[860px]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className="d-panel flex min-w-0 flex-col p-4 @[860px]:px-5" aria-label="AI usage">
          <p className="text-base font-semibold tracking-[-0.02em] text-ink">AI usage</p>
          <p className="text-xs text-ink-faint">{O.requests} requests · 1.4 s average latency</p>
          <Bars />
        </section>

        <section className="d-panel min-w-0 p-4 @[860px]:px-5" aria-label="At a glance">
          <p className="text-base font-semibold tracking-[-0.02em] text-ink">At a glance</p>
          <ul className="mt-3 grid gap-2">
            <Glance tile="var(--d-tile-blue)" icon={Inbox} title="Open tickets" sub={`${COUNTS.unassigned} unassigned`} label="Now" value={String(COUNTS.open)} />
            <Glance tile="var(--d-tile-yellow)" icon={Ticket} title="Tickets opened" sub={`${O.ticketsClosed} closed in this period`} label="7 days" value={String(O.ticketsOpened)} />
            <Glance tile="var(--d-tile-green)" icon={Timer} title="Time to close" sub="4% reopened" label="Median" value="2h 14m" />
            <Glance
              tile="var(--d-tile-pink)"
              icon={Gauge}
              title="Plan usage"
              sub={`${(REPLIES.used / 1000).toFixed(1)}K of ${REPLIES.limit / 1000}K replies`}
              label="This month"
              value={`${Math.round((REPLIES.used / REPLIES.limit) * 100)}%`}
            />
          </ul>
        </section>
      </div>
    </div>
  );
}

function Stat({ label, icon: Icon, value, delta, sub, good, down }: { label: string; icon: LucideIcon; value: string; delta: string; sub: string; good?: boolean; down?: boolean }) {
  const Arrow = down ? ArrowDownRight : ArrowUpRight;
  return (
    <div className="d-panel flex min-h-[88px] min-w-0 flex-col justify-between gap-2 p-3.5 @[420px]:min-h-[116px] @[860px]:p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="pt-0.5 text-[0.8125rem] font-medium tracking-[-0.01em] text-ink">{label}</p>
        <span className="hidden size-8 flex-none place-items-center rounded-full bg-btn text-white @[420px]:grid" aria-hidden="true">
          <Icon size={15} />
        </span>
      </div>
      <div className="grid gap-1.5">
        <p className="flex items-start gap-1.5">
          <span className="whitespace-nowrap text-[1.5rem] font-semibold leading-none @[420px]:text-[1.75rem] tracking-[-0.035em] tabular-nums text-ink">{value}</span>
          <span className={cn('inline-flex items-center gap-0.5 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[0.625rem] font-semibold tabular-nums', good ? 'bg-live-soft text-live' : 'bg-surface-2 text-ink-muted')}>
            <Arrow size={10} className="flex-none" aria-hidden="true" />
            {delta}
          </span>
        </p>
        <p className="hidden truncate text-[0.6875rem] text-ink-faint @[420px]:block">{sub}</p>
      </div>
    </div>
  );
}

const TOP = 160;
const TICKS = [160, 120, 80, 40, 0];

/** The dashboard's one-series bar chart: white bars, the busiest day in ink with its number. */
function Bars() {
  const peak = Math.max(...REQUESTS.map((d) => d.n));
  return (
    <div className="mt-4 flex min-h-[160px] @[480px]:min-h-[190px] flex-1 gap-3" role="img" aria-label={`AI requests a day: ${REQUESTS.map((d) => `${d.day} ${d.n}`).join(', ')}`}>
      <div className="flex w-6 flex-none flex-col justify-between pb-5 text-right text-[0.6875rem] leading-none tabular-nums text-ink-faint" aria-hidden="true">
        {TICKS.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      <div className="relative flex-1" aria-hidden="true">
        <div className="absolute inset-x-0 bottom-5 top-0 flex flex-col justify-between py-[5px]">
          {TICKS.map((t) => (
            <span key={t} className="block border-t border-dashed border-line" />
          ))}
        </div>
        <div className="absolute inset-0 grid grid-cols-7 gap-1 @[480px]:gap-2 @[860px]:gap-3">
          {REQUESTS.map((d) => {
            const lit = d.n === peak;
            return (
              <div key={d.day} className="flex flex-col items-center">
                <div className="flex w-full flex-1 items-end justify-center py-[5px]">
                  <span
                    className={cn('flex w-full max-w-[38px] justify-center rounded-[10px] pt-1.5', lit ? 'bg-btn' : 'bg-white shadow-[inset_0_0_0_1px_rgb(40_32_100/0.07)]')}
                    style={{ height: `${(d.n / TOP) * 100}%` }}
                  >
                    {lit && <span className="h-[18px] rounded-[6px] bg-white px-0.5 text-[0.625rem] @[480px]:px-1.5 @[480px]:text-[0.6875rem] font-semibold leading-[18px] tabular-nums text-ink">{d.n}</span>}
                  </span>
                </div>
                <span className="h-5 pt-1.5 text-[0.6875rem] leading-none text-ink-faint">{d.day}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Glance({ tile, icon: Icon, title, sub, label, value }: { tile: string; icon: LucideIcon; title: string; sub: string; label: string; value: string }) {
  return (
    <li className="flex items-center gap-2.5 rounded-[14px] bg-surface p-2 pr-3">
      <span className="d-tile size-9" style={{ background: tile }} aria-hidden="true">
        <Icon size={16} />
      </span>
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-[0.8125rem] font-semibold leading-snug text-ink">{title}</span>
        <span className="truncate text-[0.6875rem] text-ink-faint">{sub}</span>
      </span>
      <span className="flex flex-none items-baseline gap-1.5">
        <span className="hidden text-[0.6875rem] text-ink-faint @[420px]:inline">{label}</span>
        <span className="text-[0.875rem] font-semibold tabular-nums text-ink">{value}</span>
      </span>
    </li>
  );
}
