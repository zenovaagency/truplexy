import { useContext, useState } from 'react';
import { Link, Outlet, useNavigate, useNavigation } from 'react-router';
import { Dialog as D } from 'radix-ui';
import { ArrowLeft, ArrowRight, FlaskConical, Menu as MenuIcon, PauseCircle, PowerOff, Search, ShieldCheck } from 'lucide-react';
import { useHealth } from '@/lib/api/endpoints/account';
import { useSubscription, useTrialEligible } from '@/lib/api/endpoints/billing';
import { usePresenceHeartbeat, useTenant } from '@/lib/api/endpoints/business';
import { useTicketCounts } from '@/lib/api/endpoints/tickets';
import { hasNoPlan, planLabel, TRIAL_DAYS } from '@/lib/billing';
import { cn } from '@/lib/cn';
import { formatCompact } from '@/lib/format';
import { usePerformanceNav } from '@/lib/performance';
import { useFeatureNav } from '@/lib/features';
import { useLiveUpdates } from '@/lib/realtime';
import { ScopeContext, useScopeCtx } from '@/lib/session/scope-context';
import { useHotkeys, useIsLarge } from '@/hooks';
import { BUSINESS_NAV, PLATFORM_NAV, type NavItem } from '@/app/nav';
import { Badge, Button, Kbd, MOD, Progress, Tip } from '@/components/ui';
import { Sidebar } from '@/components/layout/Sidebar';
import { PageTabs, SectionNav } from '@/components/layout/TopNav';
import { LogoMark } from '@/components/layout/Brand';
import { ScopeSwitcher } from '@/components/layout/ScopeSwitcher';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { UserMenu } from '@/components/layout/UserMenu';
import { CommandPalette } from '@/components/layout/CommandPalette';

const MOCKS = import.meta.env.VITE_USE_MOCKS === 'true';

/**
 * The frame around every signed-in page. From 1024px: a top bar with the
 * menu's sections in a dark pill, and a row of pill tabs for the current
 * section's pages. Below that, the same menu opens as a drawer.
 */
export function AppShell({ variant }: { variant: 'business' | 'platform' }) {
  const isLarge = useIsLarge();
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const navigation = useNavigation();
  const scope = useContext(ScopeContext)?.scope;

  useHotkeys({ 'mod+k': () => setPalette((o) => !o), '/': () => setPalette(true) });

  return (
    <div className="min-h-dvh">
      {/* Route-change progress: lazy pages load their chunk on first visit. */}
      {navigation.state === 'loading' && (
        <div className="fixed inset-x-0 top-0 z-[70] h-0.5 overflow-hidden" role="progressbar" aria-label="Loading page">
          <div className="thread-h h-full w-1/3 animate-route-bar" />
        </div>
      )}

      {!isLarge && (
        <D.Root open={drawer} onOpenChange={setDrawer}>
          <D.Portal>
            <D.Overlay className="fixed inset-0 z-50 bg-[var(--overlay)] animate-fade-in" />
            <D.Content className="fixed inset-y-2 left-2 z-50 w-[min(300px,86vw)] overflow-hidden rounded-[var(--radius-panel)] bg-paper shadow-lg outline-none animate-slide-in-left">
              <D.Title className="sr-only">Navigation</D.Title>
              <D.Description className="sr-only">Pages in this workspace</D.Description>
              {variant === 'business' ? <BusinessSidebar onNavigate={() => setDrawer(false)} /> : <PlatformSidebar onNavigate={() => setDrawer(false)} />}
            </D.Content>
          </D.Portal>
        </D.Root>
      )}

      <div className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-20 shrink-0 bg-[var(--chrome-bg)] backdrop-blur-xl backdrop-saturate-150">
          <div className="relative mx-auto flex h-16 w-full max-w-[1360px] items-center gap-2 px-[var(--page-x)]">
            {!isLarge && (
              <Button icon variant="ghost" className="rounded-full bg-surface" onClick={() => setDrawer(true)} aria-label="Open navigation">
                <MenuIcon />
              </Button>
            )}
            {isLarge ? (
              <HomeMark variant={variant} />
            ) : variant === 'business' ? (
              <ScopeSwitcher />
            ) : (
              <div className="flex items-center gap-2 text-[0.8125rem] font-semibold text-ink">
                <ShieldCheck className="size-4 text-accent" />
                Platform console
              </div>
            )}

            {isLarge && (
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                {variant === 'business' ? <BusinessSectionNav /> : <PlatformSectionNav />}
              </div>
            )}

            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              {MOCKS && (
                <Tip content="Sample data, stored in this browser. Use the account menu to preview other roles.">
                  <span>
                    <Badge tone="violet" className="hidden sm:inline-flex">
                      <FlaskConical className="size-3" /> Demo
                    </Badge>
                  </span>
                </Tip>
              )}
              <Tip content={<span className="inline-flex items-center gap-1">Search or jump to <Kbd>{MOD}</Kbd><Kbd>K</Kbd></span>}>
                <Button icon variant="ghost" className="size-10 rounded-full bg-surface" onClick={() => setPalette(true)} aria-label="Search">
                  <Search />
                </Button>
              </Tip>
              {variant === 'business' && <LiveUpdates />}
              {variant === 'business' && <Presence />}
              <ThemeToggle />
              <ApiStatusDot />
              <UserMenu />
            </div>
          </div>

          {isLarge && (
            <div className="mx-auto flex h-[60px] w-full max-w-[1360px] items-center gap-3 px-[var(--page-x)]">
              {variant === 'business' ? <BusinessPageTabs /> : <PlatformPageTabs />}
              <div className="ml-auto flex shrink-0 items-center gap-2">
                {variant === 'business' ? (
                  <>
                    <PlanPill />
                    <PlatformConsoleLink />
                    <div className="flex h-10 items-center rounded-full bg-surface px-1 shadow-[0_0_0_1px_var(--color-line)]">
                      <ScopeSwitcher />
                    </div>
                  </>
                ) : (
                  <Link to="/" className="pill shadow-[0_0_0_1px_var(--color-line)]">
                    <ArrowLeft className="size-4" />
                    My businesses
                  </Link>
                )}
              </div>
            </div>
          )}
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

/** The round logo mark at the top left, as a link home. */
function HomeMark({ variant }: { variant: 'business' | 'platform' }) {
  const ctx = useContext(ScopeContext);
  const home = variant === 'business' && ctx ? ctx.href('overview') : '/platform';
  return (
    <Link to={home} className="flex shrink-0 items-center gap-2.5 rounded-full" aria-label="Truplexy home">
      <span className="grid size-10 place-items-center rounded-full bg-btn text-btn-ink">
        <LogoMark className="h-[18px] text-btn-ink" />
      </span>
      {variant === 'platform' && <Badge tone="warn">Admin</Badge>}
    </Link>
  );
}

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

function BusinessSectionNav() {
  return <SectionNav {...useBusinessNav()} />;
}

function BusinessPageTabs() {
  return <PageTabs {...useBusinessNav()} />;
}

function PlatformSectionNav() {
  return <SectionNav {...usePlatformNav()} />;
}

function PlatformPageTabs() {
  return <PageTabs {...usePlatformNav()} />;
}

function PlatformConsoleLink() {
  const { isPlatformAdmin } = useScopeCtx();
  if (!isPlatformAdmin) return null;
  return (
    <Tip content="Platform console">
      <Link to="/platform" className="grid size-10 place-items-center rounded-full bg-surface text-ink shadow-[0_0_0_1px_var(--color-line)] transition-colors hover:bg-surface-2" aria-label="Platform console">
        <ShieldCheck className="size-4" />
      </Link>
    </Tip>
  );
}

function BusinessSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { can, isPlatformAdmin, href, membership } = useScopeCtx();
  const { sections, hrefFor, counts } = useBusinessNav();
  const plan = membership?.plan;
  return (
    <Sidebar
      sections={sections}
      hrefFor={hrefFor}
      counts={counts}
      collapsed={false}
      onNavigate={onNavigate}
      homeHref={href('overview')}
      badge={plan && <Badge tone={hasNoPlan(plan) ? 'warn' : 'accent'} className={cn('ml-auto', !hasNoPlan(plan) && 'capitalize')}>{planLabel(plan)}</Badge>}
      footer={
        <div className="grid gap-2">
          {can('members.read') && <PlanUsage />}
          {isPlatformAdmin && (
            <Link
              to="/platform"
              onClick={onNavigate}
              className="flex h-10 items-center gap-3 rounded-full px-3 text-[0.8125rem] font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <ShieldCheck className="size-[18px] text-ink-faint" />
              Platform console
            </Link>
          )}
        </div>
      }
    />
  );
}

/** The plan's reply allowance as a compact pill beside the scope switcher (2xl and up). */
function PlanPill() {
  const { can, href, membership } = useScopeCtx();
  const t = useTenant();
  if (!can('members.read') || !t.data) return null;
  const used = t.data.usage.replies_this_month;
  const limit = t.data.limits.replies_per_month;
  const off = hasNoPlan(t.data.plan);
  const ratio = limit && !off ? Math.min(1, used / limit) : 0;
  const plan = membership?.plan;
  return (
    <Tip content="AI replies this month, against your plan">
      <Link to={href('settings/plan')} className="pill hidden gap-2.5 shadow-[0_0_0_1px_var(--color-line)] 2xl:inline-flex">
        {plan && <span className={cn('capitalize', hasNoPlan(plan) && 'text-warn')}>{planLabel(plan)}</span>}
        <span className="h-1.5 w-14 overflow-hidden rounded-full bg-surface-3" aria-hidden>
          <span className={cn('block h-full rounded-full', ratio >= 1 ? 'bg-danger' : ratio >= 0.8 ? 'bg-warn' : 'bg-btn')} style={{ width: `${Math.max(4, ratio * 100)}%` }} />
        </span>
        <span className="tabular-nums text-ink-faint">{off ? 'Off' : `${formatCompact(used)} / ${limit > 0 ? formatCompact(limit) : '∞'}`}</span>
      </Link>
    </Tip>
  );
}

/** Replies this month against the plan: the limit that stops the assistant answering. */
function PlanUsage() {
  const { href } = useScopeCtx();
  const t = useTenant();
  if (!t.data) return null;
  const used = t.data.usage.replies_this_month;
  const limit = t.data.limits.replies_per_month;
  // Without a plan the bots don't reply: a limit of 0 there isn't unlimited.
  const off = hasNoPlan(t.data.plan);
  const ratio = limit && !off ? used / limit : 0;
  return (
    <Link to={href('settings/plan')} className="grid gap-2 rounded-[16px] bg-surface p-3 transition-colors hover:bg-surface-2">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold text-ink">AI replies</span>
        <span className="tabular-nums text-ink-faint">
          {off ? 'Off' : `${formatCompact(used)} / ${limit > 0 ? formatCompact(limit) : '∞'}`}
        </span>
      </div>
      <Progress value={ratio} tone={ratio >= 1 ? 'danger' : ratio >= 0.8 ? 'warn' : 'accent'} label="AI replies this month" />
    </Link>
  );
}

function PlatformSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { sections, hrefFor } = usePlatformNav();
  return (
    <Sidebar
      sections={sections}
      hrefFor={hrefFor}
      collapsed={false}
      onNavigate={onNavigate}
      homeHref="/platform"
      badge={<Badge tone="warn" className="ml-auto">Admin</Badge>}
      footer={
        <Link
          to="/"
          onClick={onNavigate}
          className="flex h-10 items-center gap-3 rounded-full px-3 text-[0.8125rem] font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <ArrowLeft className="size-[18px] text-ink-faint" />
          My businesses
        </Link>
      }
    />
  );
}

/* ------------------------------------------------------------------ */

/** Keeps the bot's live connection open so tickets refresh the moment customers write. Shows nothing. */
function LiveUpdates() {
  useLiveUpdates();
  return null;
}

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
        <span className="size-1.5 rounded-full bg-danger" /> API down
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
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-b border-warn/30 bg-warn-soft px-[var(--page-x)] py-2.5 text-[0.8125rem] text-ink" role="status">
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
    <div className="flex items-center gap-2.5 border-b border-warn/30 bg-warn-soft px-[var(--page-x)] py-2.5 text-[0.8125rem] text-ink" role="status">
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
