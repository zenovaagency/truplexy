import { BookOpen, FileText, FilePlus2, FileUp, FlaskConical, Globe, Lightbulb, Search, Sparkles, Ticket, Trash2, Upload } from 'lucide-react';
import { DOCS, DOC_TOTAL, type DemoDoc } from '@/data/dashboard-demo';
import { cn } from '@/lib/utils';
import { Meter, PageHead, Pills, SearchBox, Status } from './ui';

const KIND_ICON = { file: FileText, article: Sparkles, web: Globe, ticket: Ticket } satisfies Record<DemoDoc['kind'], unknown>;

/** The dashboard's Knowledge base page, on its Documents tab. */
export function KnowledgeView() {
  return (
    <div className="d-page">
      <PageHead title="Knowledge base">
        <span className="d-btn ghost hidden @[900px]:inline-flex">
          <FilePlus2 /> Write article
        </span>
        <span className="d-btn ghost hidden @[760px]:inline-flex">
          <Globe /> Add website
        </span>
        <span className="d-btn">
          <Upload /> Upload files
        </span>
      </PageHead>
      <div className="overflow-hidden rounded-full p-px">
        <Pills
          items={[
            { label: 'Documents', icon: <BookOpen />, count: DOC_TOTAL.used, on: true },
            { label: 'Websites', icon: <Globe /> },
            { label: 'Suggested', icon: <Lightbulb />, count: 3 },
            { label: 'Test retrieval', icon: <FlaskConical /> },
          ]}
        />
      </div>
      <div className="d-panel">
        <div className="flex items-center gap-4 border-b border-line p-3">
          <SearchBox icon={<Search />} className="flex-1">
            Search titles and file names
          </SearchBox>
          <span className="flex flex-none items-center gap-3 text-xs text-ink-muted">
            <span className="tabular-nums">
              <b className="font-semibold text-ink">{DOC_TOTAL.used}</b> / {DOC_TOTAL.limit.toLocaleString('en-US')}
              <span className="hidden @[480px]:inline"> documents</span>
            </span>
            <Meter value={DOC_TOTAL.used / DOC_TOTAL.limit} className="hidden w-20 @[700px]:block" />
          </span>
        </div>
        <div className="px-1.5 pb-2 pt-1.5 @[480px]:px-2.5 @[480px]:pt-2">
          <table className="d-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Status</th>
                <th className="hidden text-right @[900px]:table-cell">Passages</th>
                <th className="hidden text-right @[900px]:table-cell">Size</th>
                <th className="hidden text-right @[600px]:table-cell">Updated</th>
                <th className="hidden @[1040px]:table-cell" aria-hidden="true"></th>
              </tr>
            </thead>
            <tbody>
              {DOCS.map((d) => {
                const Icon = KIND_ICON[d.kind];
                return (
                  <tr key={d.title}>
                    <td>
                      <span className="flex items-center gap-3">
                        <span className={cn('grid size-8 flex-none place-items-center rounded-[9px]', d.kind === 'file' ? 'bg-qualified-soft text-qualified' : 'bg-accent-soft text-accent')} aria-hidden="true">
                          <Icon size={16} />
                        </span>
                        <span className="grid min-w-0">
                          <span className="truncate font-semibold text-ink">{d.title}</span>
                          <span className="truncate text-[0.6875rem] text-ink-faint">{d.source}</span>
                        </span>
                      </span>
                    </td>
                    <td>
                      {d.progress ? (
                        <span className="grid w-24 gap-1">
                          <Status glyph="working" tone="text-[var(--d-violet)]">
                            Processing
                          </Status>
                          <Meter value={d.progress} />
                        </span>
                      ) : (
                        <Status glyph="done" tone="text-live">
                          Indexed
                        </Status>
                      )}
                    </td>
                    <td className="hidden text-right tabular-nums text-ink-muted @[900px]:table-cell">{d.passages}</td>
                    <td className="hidden whitespace-nowrap text-right tabular-nums text-ink-muted @[900px]:table-cell">{d.size}</td>
                    <td className="hidden whitespace-nowrap text-right text-ink-muted @[600px]:table-cell">{d.updated}</td>
                    <td className="hidden text-ink-muted @[1040px]:table-cell" aria-hidden="true">
                      <span className="flex w-[42px] justify-end gap-3.5">
                        {d.kind === 'file' && <FileUp size={14} />}
                        <Trash2 size={14} />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
