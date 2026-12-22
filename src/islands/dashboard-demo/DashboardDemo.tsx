import { useState, type ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { IntegrationsView } from './IntegrationsView';
import { KnowledgeView } from './KnowledgeView';
import { OverviewView } from './OverviewView';
import { Shell, type ViewId } from './Shell';
import { TicketsView } from './TicketsView';

const VIEWS: { id: ViewId; path: string; caption: string; View: () => ReactNode }[] = [
  {
    id: 'overview',
    path: 'overview',
    caption: 'What your assistant handled this week, and what still needs a person.',
    View: OverviewView,
  },
  {
    id: 'tickets',
    path: 'tickets',
    caption: 'Every channel in one queue. Pick a view or open a ticket to look around.',
    View: TicketsView,
  },
  {
    id: 'knowledge',
    path: 'knowledge',
    caption: 'The files, articles and web pages your assistant answers from.',
    View: KnowledgeView,
  },
  {
    id: 'integrations',
    path: 'integrations',
    caption: 'Each channel your assistant is on, and whether it is running.',
    View: IntegrationsView,
  },
];

/**
 * The Truplexy dashboard on sample data: a browser window that shows one
 * page at a time, picked in its sidebar. It shares no code with the dashboard (a
 * separate build): the look is copied, through the `.app-demo` styles in
 * global.css. When the dashboard's design changes, change it here too.
 *
 * Only the sidebar's rows for these pages and the Tickets page respond. The
 * rest is drawn, and what would be a control is hidden from assistive tech.
 *
 * `children` is drawn behind the window (the hero's aurora). It measures the
 * window's wrapper, so the caption stays outside that.
 */
export default function DashboardDemo({ initial = 'overview', fade = false, children }: { initial?: ViewId; fade?: boolean; children?: ReactNode }) {
  const [view, setView] = useState<ViewId>(initial);
  const current = VIEWS.find((v) => v.id === view)!;

  return (
    <div>
      <div className="relative isolate text-left" data-demo-window>
        {children}
        <div
          className={cn('overflow-hidden rounded-[22px] border border-line bg-surface shadow-[var(--shadow-lg)]', fade && 'hero-fade')}
        >
          {/* No browser bar on phones: the page fills the card, as the dashboard fills a phone. */}
          <div className="hidden items-center gap-3 border-b border-line bg-surface-2/70 px-4 py-2.5 sm:flex">
            <span className="flex flex-1 gap-1.5" aria-hidden="true">
              <span className="size-2.5 rounded-full bg-[#ff5f57]" />
              <span className="size-2.5 rounded-full bg-[#febc2e]" />
              <span className="size-2.5 rounded-full bg-[#28c840]" />
            </span>
            <span className="flex h-7 w-[340px] items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-3 text-xs text-ink-faint" aria-hidden="true">
              <Lock size={11} className="flex-none" />
              <span className="truncate">app.truplexy.com/{current.path}</span>
            </span>
            {/* Balances the dots, so the address stays centred. */}
            <span className="flex-1" aria-hidden="true" />
          </div>
          <div className="app-demo @container h-[720px] max-h-[88svh] min-h-[560px]">
            <Shell view={view} onView={setView}>
              <current.View key={view} />
            </Shell>
          </div>
        </div>
      </div>

      <p className="mt-6 text-balance text-center sm:mt-8 text-[0.85rem] text-ink-faint">
        {current.caption}
        {/* The sidebar needs a window of about 744px; below that the top bar has a menu. */}
        <span className="hidden min-[744px]:inline"> Pick a page in the sidebar to see more.</span>
        <span className="min-[744px]:hidden"> Open the menu to see more pages.</span>
      </p>
    </div>
  );
}
