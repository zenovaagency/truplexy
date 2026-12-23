import type { DocumentStatus, ReplyStatus, Role, TicketStatus } from '@/lib/api/types';
import { ROLE_LABEL } from '@/lib/permissions';
import { Badge, type Glyph, type Tone } from '@/components/ui';

export const TICKET_STATUS: Record<TicketStatus, { label: string; tone: Tone; glyph: Glyph }> = {
  open: { label: 'Open', tone: 'accent', glyph: 'open' },
  closed: { label: 'Closed', tone: 'neutral', glyph: 'done' },
};

export const TICKET_STATUSES = Object.keys(TICKET_STATUS) as TicketStatus[];

export function TicketStatusBadge({ status, className }: { status: TicketStatus; className?: string }) {
  const s = TICKET_STATUS[status];
  return (
    <Badge tone={s.tone} glyph={s.glyph} className={className}>
      {s.label}
    </Badge>
  );
}

export const DOC_STATUS: Record<DocumentStatus, { label: string; tone: Tone; glyph: Glyph }> = {
  indexed: { label: 'Indexed', tone: 'live', glyph: 'done' },
  processing: { label: 'Processing', tone: 'accent', glyph: 'working' },
  failed: { label: 'Failed', tone: 'danger', glyph: 'failed' },
  pending_upload: { label: 'Waiting for upload', tone: 'neutral', glyph: 'draft' },
};

export function DocStatusBadge({ status }: { status: DocumentStatus }) {
  const s = DOC_STATUS[status];
  return (
    <Badge tone={s.tone} glyph={s.glyph}>
      {s.label}
    </Badge>
  );
}

export const REPLY_STATUS: Record<ReplyStatus, { label: string; tone: Tone; glyph: Glyph }> = {
  answered: { label: 'Answered', tone: 'live', glyph: 'done' },
  clarification_required: { label: 'Asked to clarify', tone: 'cyan', glyph: 'waiting' },
  no_answer: { label: 'No answer found', tone: 'warn', glyph: 'alert' },
  handoff: { label: 'Handed to a person', tone: 'violet', glyph: 'person' },
  escalated: { label: 'Escalated', tone: 'danger', glyph: 'person' },
};

export function ReplyStatusBadge({ status }: { status: ReplyStatus }) {
  const s = REPLY_STATUS[status] ?? { label: status, tone: 'neutral' as Tone, glyph: 'off' as Glyph };
  return <Badge tone={s.tone} glyph={s.glyph}>{s.label}</Badge>;
}

const ROLE_TONE: Record<Role, Tone> = { owner: 'violet', admin: 'accent', editor: 'cyan', agent: 'live', viewer: 'neutral' };

export function RoleBadge({ role }: { role: Role }) {
  return <Badge tone={ROLE_TONE[role]}>{ROLE_LABEL[role]}</Badge>;
}
