import { useContext, useState, type CSSProperties } from 'react';
import { Link, Outlet, useNavigate, useNavigation } from 'react-router';
import { Dialog as D } from 'radix-ui';
import { ArrowLeft, ArrowRight, Gauge, Menu as MenuIcon, PauseCircle, PowerOff, Search, ShieldCheck } from 'lucide-react';
import { useHealth } from '@/lib/api/endpoints/account';
import { useSubscription, useTrialEligible } from '@/lib/api/endpoints/billing';
import { usePresenceHeartbeat, useTenant } from '@/lib/api/endpoints/business';
import { useTicketCounts } from '@/lib/api/endpoints/tickets';
import { hasNoPlan, TRIAL_DAYS } from '@/lib/billing';
import { formatCompact } from '@/lib/format';
import { usePerformanceNav } from '@/lib/performance';
import { useFeatureNav } from '@/lib/features';
import { ScopeContext, useScopeCtx } from '@/lib/session/scope-context';
import { useHotkeys, useIsDesktop, useIsTablet, useStoredState } from '@/hooks';
import { BUSINESS_NAV, PLATFORM_NAV, type NavItem } from '@/app/nav';
import { Badge, Button, Dot, Kbd, MOD, Progress, Tip } from '@/components/ui';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { Sidebar, SidebarLink } from '@/components/layout/Sidebar';
import { ScopeSwitcher } from '@/components/layout/ScopeSwitcher';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { UserMenu } from '@/components/layout/UserMenu';
import { CommandPalette } from '@/components/layout/CommandPalette';

/**
 * The frame around every signed-in page: a floating sidebar (full from 1280px unless collapsed, an icon
 * rail from 768px, a drawer below that), a top bar, and the routed page.
 */
export function AppShell({ variant }: { variant: 'business' | 'platform' }) {
  const isDesktop = useIsDesktop();
  const isTablet = useIsTablet();
  const [pinnedCollapsed, setPinnedCollapsed] = useStoredState('truplexy.sidebar.collapsed', false);
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const navigation = useNavigation();
  const scope = useContext(ScopeContext)?.scope;

  useHotkeys({ 'mod+k': () => setPalette((o) => !o), '/': () => setPalette(true) });

  const collapsed = !isDesktop || pinnedCollapsed;
  const width = collapsed ? 'var(--rail-w)' : 'var(--sidebar-w)';
  const Nav = variant === 'business' ? BusinessSidebar : PlatformSidebar;

  return (
    <div className="min-h-dvh">
      {/* Route-change progress: lazy pages load their chunk on first visit. */}
      {navigation.state === 'loading' && (
        <div className="fixed inset-x-0 top-0 z-[70] h-0.5 overflow-hidden" role="progressbar" aria-label="Loading page">
          <div className="thread-h h-full w-1/3 animate-route-bar" />
        </div>
      )}

      {isTablet ? (
        <aside
          className="panel fixed bottom-[var(--shell-gap)] left-[var(--shell-gap)] top-[var(--shell-gap)] z-30 overflow-hidden transition-[width] duration-300 ease-[var(--ease-out-expo)]"
          style={{ width }}
        >
          <Nav collapsed={collapsed} onToggleCollapsed={isDesktop ? () => setPinnedCollapsed(!pinnedCollapsed) : undefined} />
        </aside>
      ) : (
        <D.Root open={drawer} onOpenChange={setDrawer}>
          <D.Portal>
            <D.Overlay className="fixed inset-0 z-50 bg-[var(--overlay)] animate-fade-in" />
            <D.Content className="fixed inset-y-2 left-2 z-50 w-[min(300px,86vw)] overflow-hidden rounded-[var(--radius-panel)] bg-paper shadow-lg outline-none animate-slide-in-left">
              <D.Title className="sr-only">Navigation</D.Title>
              <D.Description className="sr-only">Pages in this workspace</D.Description>
              <Nav collapsed={false} inDrawer onNavigate={() => setDrawer(false)} />
            </D.Content>
          </D.Portal>
        </D.Root>
      )}

      <div
        className="flex min-h-dvh flex-col transition-[padding] duration-300 ease-[var(--ease-out-expo)]"
        style={{ '--shell-x': isTablet ? `calc(${width} + var(--shell-gap))` : '0px', paddingLeft: 'var(--shell-x)' } as CSSProperties}
      >
        <header className="topbar sticky top-0 z-20 shrink-0">
          {/* Equal outer columns centre the search box. Below 1536px the names on the left need that room more. */}
          <div className="grid h-[var(--topbar-h)] grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-[var(--page-x)] lg:grid-cols-[minmax(0,1fr)_clamp(210px,21vw,420px)_auto] 2xl:grid-cols-[minmax(0,1fr)_clamp(210px,21vw,420px)_minmax(0,1fr)] lg:gap-4">
            <div className="flex min-w-0 items-center gap-1">
              {!isTablet && (
                <Button icon variant="quiet" className="shrink-0" onClick={() => setDrawer(true)} aria-label="Open navigation">
                  <MenuIcon />
                </Button>
              )}
              {variant === 'business' ? (
                <ScopeSwitcher />
              ) : (
                <div className="flex items-center gap-2.5 whitespace-nowrap px-1.5 text-[0.875rem] font-semibold text-ink">
                  <span className="tile tile-violet size-8 !rounded-[10px] [&_svg]:size-[18px]">
                    <ShieldCheck />
                  </span>
                  Platform console
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setPalette(true)}
              className="topbar-search hidden h-10 w-full items-center gap-2.5 rounded-full pl-4 pr-2.5 text-[0.8125rem] text-ink-faint lg:flex"
            >
              <Search className="size-4" />
              <span className="flex-1 truncate text-left">Search or jump to…</span>
              <span className="flex gap-1">
                <Kbd>{MOD}</Kbd>
                <Kbd>K</Kbd>
              </span>
            </button>

            <div className="flex items-center justify-end gap-0.5 sm:gap-1">
              <ApiStatusDot />
              <Button icon variant="quiet" className="lg:hidden" onClick={() => setPalette(true)} aria-label="Search">
                <Search />
              </Button>
              {variant === 'business' && scope && <NotificationBell key={`${scope.tenant}/${scope.bot}`} />}
              {variant === 'business' && <Presence />}
              {/* On phones it is in the drawer, to leave room for the business's name. */}
              {isTablet && <ThemeToggle />}
              <span className="mx-1.5 hidden h-5 w-px bg-ink/10 sm:block" aria-hidden />
              <UserMenu />
            </div>
          </div>
        </header>

        {variant === 'business' && <SuspendedBanner />}
        {variant === 'business' && <NoPlanBanner />}

        <main id="main" className="flex-1" key={scope ? `${scope.tenant}/${scope.bot}` : 'platform'}>
          <Outlet />
        </main>
      </div>

      <CommandPalette open={palette} onOpenChange={setPalette} />
      {variant === 'business' && <GoShortcuts />}
    </div>
  );
}

/* ------------------------------------------------------------------ */

/** The business menu, filtered to what this role can open and this API serves. */
function useBusinessNav() {
  const { can, href } = useScopeCtx();
  const counts = useTicketCounts(can('tickets.read'));
  const served = usePerformanceNav();
  const featured = useFeatureNav();
  const sections = BUSINESS_NAV.map((s) => ({ ...s, items: s.items.filter((i) => (!i.permission || can(i.permission)) && served(i) && featured(i)) }));
  return { sections, hrefFor: (i: NavItem) => href(i.path), counts: { tickets: counts.data?.needs_reply } };
}

function usePlatformNav() {
  const served = usePerformanceNav();
  return { sections: PLATFORM_NAV.map((s) => ({ ...s, items: s.items.filter(served) })), hrefFor: (i: NavItem) => i.path };
}

interface NavProps {
  collapsed: boolean;
  inDrawer?: boolean;
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
}

function BusinessSidebar({ collapsed, inDrawer, onToggleCollapsed, onNavigate }: NavProps) {
  const { can, isPlatformAdmin, href } = useScopeCtx();
  return (
    <Sidebar
      {...useBusinessNav()}
      collapsed={collapsed}
      onToggleCollapsed={onToggleCollapsed}
      onNavigate={onNavigate}
      homeHref={href('overview')}
      aside={inDrawer && <ThemeToggle />}
      footer={
        <>
          {can('members.read') && <PlanUsage collapsed={collapsed} onNavigate={onNavigate} />}
          {isPlatformAdmin && <SidebarLink to="/platform" onClick={onNavigate} icon={<ShieldCheck />} label="Platform console" collapsed={collapsed} />}
        </>
      }
    />
  );
}

/** Replies this month against the plan: the limit that stops the assistant answering. */
function PlanUsage({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { href } = useScopeCtx();
  const t = useTenant();
  if (!t.data) return null;
  const used = t.data.usage.replies_this_month;
  const limit = t.data.limits.replies_per_month;
  // Without a plan the bots don't reply: a limit of 0 there isn't unlimited.
  const off = hasNoPlan(t.data.plan);
  const ratio = limit && !off ? used / limit : 0;
  const figure = off ? 'Off' : `${formatCompact(used)} / ${limit > 0 ? formatCompact(limit) : '∞'}`;
  if (collapsed) return <SidebarLink to={href('settings/plan')} onClick={onNavigate} icon={<Gauge />} label={`AI replies: ${figure}`} collapsed />;
  return (
    <Link to={href('settings/plan')} onClick={onNavigate} className="mb-1 grid gap-2 rounded-[14px] bg-surface p-3 transition-colors hover:bg-hover">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold text-ink">AI replies</span>
        <span className="tabular-nums text-ink-faint">{figure}</span>
      </div>
      <Progress value={ratio} tone={ratio >= 1 ? 'danger' : ratio >= 0.8 ? 'warn' : 'accent'} label="AI replies this month" />
    </Link>
  );
}

function PlatformSidebar({ collapsed, inDrawer, onToggleCollapsed, onNavigate }: NavProps) {
  return (
    <Sidebar
      {...usePlatformNav()}
      collapsed={collapsed}
      onToggleCollapsed={onToggleCollapsed}
      onNavigate={onNavigate}
      homeHref="/platform"
      aside={
        <>
          <Badge tone="warn">Admin</Badge>
          {inDrawer && <ThemeToggle />}
        </>
      }
      footer={<SidebarLink to="/" onClick={onNavigate} icon={<ArrowLeft />} label="My businesses" collapsed={collapsed} />}
    />
  );
}

/* ------------------------------------------------------------------ */

/** Tells the API a member has the dashboard open, so tickets can be assigned to them. */
function Presence() {
  const ctx = useContext(ScopeContext);
  return ctx?.membership ? <PresenceBeat /> : null;
}

function PresenceBeat() {
  usePresenceHeartbeat(true);
  return null;
}

function ApiStatusDot() {
  const h = useHealth();
  const down = h.isError;
  if (!down) return null;
  return (
    <Tip content="The Truplexy API isn't answering. Changes may fail until it's back.">
      <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-danger-soft px-2.5 text-xs font-semibold text-danger">
        <Dot pulse /> API down
      </span>
    </Tip>
  );
}

function NoPlanBanner() {
  const { businessPlan, businessStatus, can, href } = useScopeCtx();
  const off = hasNoPlan(businessPlan) && businessStatus !== 'suspended';
  // Promise a trial only when the API says one would be sold, as the Plan tab does.
  const trial = useTrialEligible(off && can('usage.read')).data !== false;
  // A subscription that is behind on payment (or paused) switches the plan off too; there the fix is the card, not a new plan.
  const status = useSubscription(off && can('usage.read')).data?.status;
  const unpaid = status === 'past_due' || status === 'paused';
  // A suspended business has its own banner.
  if (!off) return null;
  return (
    <div className="mx-[var(--page-x)] mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-[16px] border border-warn/30 bg-warn-soft px-4 py-2.5 text-[0.8125rem] text-ink" role="status">
      <PowerOff className="size-4 shrink-0 text-warn" />
      <p className="min-w-0 flex-1">
        <span className="font-semibold">Your bots are off.</span>{' '}
        <span className="text-ink-muted">
          {unpaid
            ? status === 'paused'
              ? 'Your subscription is paused, so customers get no AI replies until it is resumed.'
              : 'Your last payment failed, so customers get no AI replies. Update your card to turn them back on.'
            : `This business has no plan, so customers get no AI replies. ${trial ? `Start your ${TRIAL_DAYS}-day free trial to turn them on.` : 'Choose a plan to turn them on.'}`}
        </span>
      </p>
      <Link to={href('settings/plan')} className="inline-flex shrink-0 items-center gap-1 font-medium text-accent hover:underline">
        {unpaid ? 'Update billing' : trial ? 'Start free trial' : 'Choose a plan'} <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
}

function SuspendedBanner() {
  const { businessStatus } = useScopeCtx();
  if (businessStatus !== 'suspended') return null;
  return (
    <div className="mx-[var(--page-x)] mt-1 flex items-center gap-2.5 rounded-[16px] border border-warn/30 bg-warn-soft px-4 py-2.5 text-[0.8125rem] text-ink" role="status">
      <PauseCircle className="size-4 shrink-0 text-warn" />
      <p>
        <span className="font-semibold">This business is suspended.</span> <span className="text-ink-muted">You can read everything, but changes and AI replies are paused. Contact Truplexy support to restore it.</span>
      </p>
    </div>
  );
}

/** "g t" → Tickets, "g k" → Knowledge, and so on, for the tabs this role can open. */
function GoShortcuts() {
  const { can, href } = useScopeCtx();
  const nav = useNavigate();
  const served = usePerformanceNav();
  const featured = useFeatureNav();
  const bindings: Record<string, () => void> = {};
  for (const item of BUSINESS_NAV.flatMap((s) => s.items)) {
    if (item.key && (!item.permission || can(item.permission)) && served(item) && featured(item)) bindings[`g ${item.key}`] = () => nav(href(item.path));
  }
  useHotkeys(bindings);
  return null;
}
