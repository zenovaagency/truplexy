import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  ChevronsUpDown,
  ClipboardList,
  FlaskConical,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Menu,
  Moon,
  Package,
  Plug,
  ScrollText,
  Search,
  SlidersHorizontal,
  UserRound,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { LOGO_HEIGHT, LOGO_INNER, LOGO_WIDTH, MARK_BARS, MARK_VIEWBOX } from '@/assets/brand/brand-paths';
import { BOT, BUSINESS, COUNTS, ME, REPLIES } from '@/data/dashboard-demo';
import { cn } from '@/lib/utils';
import { Avatar, Meter } from './ui';

export type ViewId = 'overview' | 'tickets' | 'knowledge' | 'integrations';

/** The dashboard's menu (BUSINESS_NAV in dashboard/src/app/nav.ts). Rows with a `view` open it here. */
const NAV: { label: string; items: { label: string; icon: LucideIcon; view?: ViewId; count?: number }[] }[] = [
  {
    label: 'Home',
    items: [
      { label: 'Overview', icon: LayoutDashboard, view: 'overview' },
      { label: 'Usage', icon: BarChart3 },
    ],
  },
  {
    label: 'Support',
    items: [
      { label: 'Tickets', icon: Inbox, view: 'tickets', count: COUNTS.needsReply },
      { label: 'Customers', icon: UserRound },
      { label: 'Queries', icon: ClipboardList },
    ],
  },
  {
    label: 'Knowledge',
    items: [
      { label: 'Knowledge base', icon: BookOpen, view: 'knowledge' },
      { label: 'Products', icon: Package },
      { label: 'Properties', icon: SlidersHorizontal },
    ],
  },
  {
    label: 'AI',
    items: [
      { label: 'Tools', icon: Wrench },
      { label: 'Playground', icon: FlaskConical },
    ],
  },
  {
    label: 'Connect',
    items: [
      { label: 'Integrations', icon: Plug, view: 'integrations' },
      { label: 'API keys', icon: KeyRound },
    ],
  },
  {
    label: 'Business',
    items: [
      { label: 'Team', icon: Users },
      { label: 'Logs', icon: ScrollText },
    ],
  },
];

const compact = (n: number) => `${+(n / 1000).toFixed(1)}K`;

/**
 * The dashboard's frame (AppShell): the floating sidebar and the top bar around
 * a page. The sidebar's rows with a page here are buttons; the others are drawn
 * and hidden from assistive tech. Where there is no room for the sidebar, a menu
 * in the top bar lists the same pages.
 */
export function Shell({ view, onView, children }: { view: ViewId; onView: (v: ViewId) => void; children: ReactNode }) {
  return (
    <div className="flex h-full min-h-0">
      <Sidebar view={view} onView={onView} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar view={view} onView={onView} />
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

function Sidebar({ view, onView }: { view: ViewId; onView: (v: ViewId) => void }) {
  return (
    <div className="d-panel my-2.5 ml-2.5 hidden w-[60px] flex-none flex-col overflow-hidden @[680px]:flex @[1040px]:w-[208px]">
      <div aria-hidden="true" className="flex h-[52px] flex-none items-center justify-center @[1040px]:justify-start @[1040px]:px-[18px]">
        <svg viewBox={MARK_VIEWBOX} fill="currentColor" className="h-[22px] w-auto text-ink @[1040px]:hidden">
          {MARK_BARS.map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
        <svg viewBox={`0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}`} fill="currentColor" className="hidden h-[23px] w-auto text-ink @[1040px]:block" dangerouslySetInnerHTML={{ __html: LOGO_INNER }} />
      </div>
      <nav aria-label="Sample dashboard pages" className="min-h-0 flex-1 overflow-hidden px-2 pt-1">
        {NAV.map((s, i) => (
          <div key={s.label} className={cn(i > 0 && 'mt-1.5 @[1040px]:mt-2.5')}>
            {i > 0 && <span className="mx-auto mb-1.5 block h-px w-5 bg-line @[1040px]:hidden" />}
            <p aria-hidden="true" className="mb-0.5 hidden px-3 text-[0.6875rem] font-medium text-ink-faint @[1040px]:block">{s.label}</p>
            {s.items.map((item) => {
              const on = item.view === view;
              const go = item.view;
              const className = cn(
                'relative mx-auto flex h-8 w-10 items-center justify-center gap-2.5 rounded-full text-left text-[0.8125rem] font-medium transition-colors duration-200 @[1040px]:h-[30px] @[1040px]:w-full @[1040px]:justify-start @[1040px]:px-3',
                on ? 'bg-btn text-white' : 'text-ink-muted',
                go && !on && 'hover:bg-[var(--d-hover)] hover:text-ink',
              );
              const row = (
                <>
                  <item.icon size={16} strokeWidth={1.9} className="flex-none" aria-hidden="true" />
                  <span className="hidden flex-1 truncate @[1040px]:block">{item.label}</span>
                  {item.count ? (
                    <>
                      <span className={cn('hidden h-[17px] min-w-[17px] place-items-center rounded-full px-1 text-[0.625rem] font-semibold tabular-nums text-white @[1040px]:grid', on ? 'bg-white/20' : 'bg-btn')}>{item.count}</span>
                      <span className={cn('absolute right-1.5 top-1.5 size-1.5 rounded-full @[1040px]:hidden', on ? 'bg-white' : 'bg-btn')} />
                    </>
                  ) : null}
                </>
              );
              return go ? (
                // Named here because the narrow sidebar shows only the icon.
                <button key={item.label} type="button" aria-label={item.label} aria-current={on ? 'page' : undefined} onClick={() => onView(go)} className={className}>
                  {row}
                </button>
              ) : (
                <span key={item.label} aria-hidden="true" className={className}>
                  {row}
                </span>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="hidden flex-none border-t border-line/70 p-2 @[1040px]:block" aria-hidden="true">
        <div className="grid gap-2 rounded-[14px] bg-surface p-2.5">
          <div className="flex items-baseline justify-between gap-2 text-[0.6875rem]">
            <span className="font-semibold text-ink">AI replies</span>
            <span className="tabular-nums text-ink-faint">
              {compact(REPLIES.used)} / {compact(REPLIES.limit)}
            </span>
          </div>
          <Meter value={REPLIES.used / REPLIES.limit} />
        </div>
      </div>
    </div>
  );
}

const PAGES = NAV.flatMap((s) => s.items).filter((i): i is typeof i & { view: ViewId } => Boolean(i.view));

/** The narrow window's page menu: only the pages that open here, in rows a thumb can hit. */
function PageMenu({ view, onView }: { view: ViewId; onView: (v: ViewId) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // A press or a focus anywhere else closes it.
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };

  return (
    <div ref={box} className="relative -ml-2.5 @[680px]:hidden" onKeyDown={(e) => e.key === 'Escape' && open && close()}>
      <button
        ref={button}
        type="button"
        aria-label="Dashboard pages"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn('grid size-10 place-items-center rounded-full text-ink transition-colors', open && 'bg-[var(--d-selected)]')}
      >
        <Menu size={19} aria-hidden="true" />
      </button>
      {open && (
        <nav aria-label="Dashboard pages" className="absolute left-0 top-12 z-20 grid w-[220px] gap-0.5 rounded-[20px] border border-line bg-surface p-1.5 shadow-[var(--shadow-lg)]">
          {PAGES.map((p) => (
            <button
              key={p.view}
              type="button"
              aria-current={p.view === view ? 'page' : undefined}
              onClick={() => {
                onView(p.view);
                close();
              }}
              className={cn('flex h-11 items-center gap-3 rounded-full px-4 text-left text-[0.875rem] font-medium', p.view === view ? 'bg-btn text-white' : 'text-ink-muted')}
            >
              <p.icon size={18} strokeWidth={1.9} className="flex-none" aria-hidden="true" />
              {p.label}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}

function Topbar({ view, onView }: { view: ViewId; onView: (v: ViewId) => void }) {
  return (
    <div className="relative z-10 flex h-[56px] flex-none items-center gap-1 px-4 text-[0.8125rem] @[680px]:gap-3 @[680px]:px-5">
      <PageMenu view={view} onView={onView} />
      <div className="flex min-w-0 flex-1 items-center gap-2 font-semibold text-ink" aria-hidden="true">
        <Avatar name={BUSINESS} size={28} className="rounded-[9px]" />
        <span className="truncate">{BUSINESS}</span>
        <ChevronsUpDown size={13} className="flex-none text-ink-faint" />
        <span className="mx-1.5 hidden h-5 w-px flex-none bg-ink/10 @[480px]:block" />
        <span className="d-tile hidden size-7 !rounded-[9px] bg-[var(--d-tile-violet)] @[480px]:grid">
          <Bot size={15} />
        </span>
        <span className="hidden truncate @[480px]:block">{BOT}</span>
        <ChevronsUpDown size={13} className="hidden flex-none text-ink-faint @[480px]:block" />
      </div>
      <span aria-hidden="true" className="hidden h-9 w-[240px] flex-none items-center gap-2 rounded-full bg-white/60 pl-3.5 pr-2 text-ink-faint shadow-[inset_0_0_0_1px_var(--color-line)] @[1000px]:flex">
        <Search size={15} />
        <span className="flex-1 truncate">Search or jump to…</span>
        <span className="d-kbd">Ctrl</span>
        <span className="d-kbd -ml-1">K</span>
      </span>
      <div aria-hidden="true" className="flex flex-none items-center justify-end gap-3.5 text-ink-muted @[1000px]:flex-1">
        <span className="relative">
          <Bell size={17} />
          <span className="absolute -right-2 -top-2 grid h-[15px] min-w-[15px] place-items-center rounded-full bg-[var(--d-danger)] px-1 text-[0.5625rem] font-semibold text-white">{COUNTS.needsReply}</span>
        </span>
        <Moon size={16} className="hidden @[480px]:block" />
        <Avatar name={ME} size={30} className="ring-2 ring-white" />
      </div>
    </div>
  );
}
