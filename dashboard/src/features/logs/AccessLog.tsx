import { useMemo, useState } from 'react';
import { Eye } from 'lucide-react';
import { useAccessLog, useMembers } from '@/lib/api/endpoints/business';
import { usePlatformAccessLog, usePlatformTenants } from '@/lib/api/endpoints/platform';
import type { AccessEvent } from '@/lib/api/types';
import { accessActor, describeAccess } from '@/lib/access';
import { formatDateTime, formatRelative } from '@/lib/format';
import { Avatar, Badge, Card, EmptyState, ErrorState, LoadMore, Page, PageHeader, Select, SkeletonRows } from '@/components/ui';

const WHO = [{ value: 'staff', label: 'Truplexy staff only' }];

interface ListProps {
  q: ReturnType<typeof useAccessLog>;
  nameOf?: (id: string) => string | undefined;
  /** Name the business of each entry, for platform admins. */
  businesses?: boolean;
  filtered: boolean;
}

function AccessList({ q, nameOf, businesses, filtered }: ListProps) {
  const rows = useMemo(() => q.data?.pages.flatMap((p) => p.data) ?? [], [q.data]);
  if (q.isPending) return <SkeletonRows rows={8} className="p-4" />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!rows.length) {
    return (
      <EmptyState
        compact={filtered}
        icon={<Eye />}
        title={filtered ? 'No views match' : 'Nothing viewed yet'}
        description={filtered ? undefined : 'Opening tickets, live chats, customers or queries shows up here.'}
      />
    );
  }
  return (
    <>
      <ul className="divide-y divide-line">
        {rows.map((e: AccessEvent) => {
          const name = accessActor(e, nameOf);
          const d = describeAccess(e);
          return (
            <li key={e.id} className="flex items-start gap-3 px-4 py-3 sm:items-center sm:px-5">
              <Avatar name={name} email={e.actor_email} size={28} className="mt-0.5 sm:mt-0" />
              <span className="grid min-w-0 flex-1 gap-1 sm:flex sm:items-center sm:gap-3">
                <span className="min-w-0 flex-1 break-words text-[0.8125rem] text-ink-muted">
                  <span className="font-semibold text-ink">{name}</span> {d.verb}
                  {d.target && <span className="break-all font-mono text-xs text-ink"> {d.target}</span>}
                  {businesses && <span className="text-ink-faint"> · {e.tenant_id === '_platform' ? 'All businesses' : e.tenant_name || e.tenant_id}</span>}
                </span>
                <span className="flex items-center gap-2">
                  {e.staff && <Badge tone="violet" className="px-2 py-px text-[0.68rem]">Truplexy staff</Badge>}
                  <time dateTime={e.created_at} title={formatDateTime(e.created_at)} className="whitespace-nowrap text-xs text-ink-faint">
                    {formatRelative(e.created_at)}
                  </time>
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <LoadMore hasMore={q.hasNextPage} loading={q.isFetchingNextPage} onLoad={() => void q.fetchNextPage()} shown={rows.length} />
    </>
  );
}

const FOOTNOTE = 'Each entry is one person opening one thing in one hour. Entries are kept for a year.';

/** Who opened this business's customer data, on the Logs page. */
export function AccessLog() {
  const [who, setWho] = useState('');
  const members = useMembers();
  const q = useAccessLog(who === 'staff');
  return (
    <Card flush>
      <div className="border-b border-line p-3">
        <Select size="sm" className="w-52" aria-label="Who" value={who} onChange={(e) => setWho(e.target.value)} placeholder="Anyone" options={WHO} />
      </div>
      <AccessList q={q} nameOf={(id) => members.data?.find((m) => m.user_id === id)?.name} filtered={Boolean(who)} />
      <p className="border-t border-line px-5 py-3 text-xs text-ink-faint">{FOOTNOTE} Lists of every business’s records that Truplexy staff open aren’t shown here.</p>
    </Card>
  );
}

/** Who opened customer data in any business, for platform admins. */
export function PlatformAccess() {
  const [who, setWho] = useState('staff');
  const [tenant, setTenant] = useState('');
  const tenants = usePlatformTenants();
  const q = usePlatformAccessLog({ staff: who === 'staff' || undefined, tenant: tenant || undefined });
  return (
    <Page>
      <PageHeader eyebrow="Platform" title="Data access" />
      <Card flush>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <Select size="sm" className="w-52" aria-label="Who" value={who} onChange={(e) => setWho(e.target.value)} placeholder="Anyone" options={WHO} />
          <Select
            size="sm"
            className="w-52"
            aria-label="Business"
            value={tenant}
            onChange={(e) => setTenant(e.target.value)}
            placeholder="All businesses"
            options={(tenants.data ?? []).map((t) => ({ value: t.id, label: t.name }))}
          />
        </div>
        <AccessList q={q} businesses filtered={Boolean(who || tenant)} />
        <p className="border-t border-line px-5 py-3 text-xs text-ink-faint">{FOOTNOTE} Direct database access isn’t in this log.</p>
      </Card>
    </Page>
  );
}
