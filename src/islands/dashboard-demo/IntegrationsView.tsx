import { Link2, MessageSquare, Pencil, Plus, Radio, Trash2, Webhook } from 'lucide-react';
import ChannelIcon from '@/components/ui/ChannelIcon';
import { BOT, CONNECTED } from '@/data/dashboard-demo';
import { PageHead, Pills, Status } from './ui';

/** The dashboard's Integrations page, on its Your channels tab. */
export function IntegrationsView() {
  return (
    <div className="d-page">
      <PageHead title="Integrations" />
      <div className="overflow-hidden rounded-full p-px">
        <Pills
          items={[
            { label: 'Your channels', icon: <Radio />, on: true },
            { label: 'Add a channel', icon: <Plus /> },
            { label: 'Chat widget', icon: <MessageSquare /> },
            { label: 'Webhook', icon: <Webhook /> },
          ]}
        />
      </div>
      <div className="d-panel">
        <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-4 @[680px]:px-5">
          <p className="truncate text-base font-semibold tracking-[-0.02em] text-ink">Channels of {BOT}</p>
          <span className="flex flex-none items-center gap-2" aria-hidden="true">
            <span className="d-btn quiet hidden @[760px]:inline-flex">
              <Link2 /> Connect a platform
            </span>
            <span className="d-btn hidden @[480px]:inline-flex">
              <Plus /> Add channel
            </span>
          </span>
        </div>
        <div className="px-1.5 pb-2 @[480px]:px-2.5">
          <table className="d-table">
            <thead>
              <tr>
                <th>Channel</th>
                <th>Status</th>
                <th className="hidden text-right @[480px]:table-cell">Tickets</th>
                <th className="hidden text-right @[900px]:table-cell">Keys</th>
                <th className="hidden @[760px]:table-cell" aria-hidden="true"></th>
              </tr>
            </thead>
            <tbody>
              {CONNECTED.map((c) => (
                <tr key={c.id}>
                  <td>
                    <span className="flex items-center gap-3">
                      <span className="grid size-8 flex-none place-items-center rounded-[10px] border border-line bg-surface" aria-hidden="true">
                        <ChannelIcon id={c.id} size={16} />
                      </span>
                      <span className="grid min-w-0">
                        <span className="truncate font-semibold text-ink">{c.name}</span>
                        <span className="truncate text-[0.6875rem] text-ink-faint">{c.detail}</span>
                      </span>
                    </span>
                  </td>
                  <td>
                    <Status glyph="live" tone="text-live">
                      Active
                    </Status>
                  </td>
                  <td className="hidden whitespace-nowrap text-right tabular-nums @[480px]:table-cell">
                    <span className="font-semibold text-ink">{c.open}</span> <span className="text-ink-faint">open · {c.tickets}</span>
                  </td>
                  <td className="hidden text-right tabular-nums text-ink-muted @[900px]:table-cell">{c.keys ?? '—'}</td>
                  <td className="hidden text-ink-muted @[760px]:table-cell" aria-hidden="true">
                    <span className="flex w-max items-center gap-3.5">
                      <span className="inline-flex h-5 w-[35px] items-center justify-end rounded-full bg-btn p-0.5">
                        <span className="size-4 rounded-full bg-white" />
                      </span>
                      <Pencil size={14} />
                      <Trash2 size={14} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
