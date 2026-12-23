import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, hasCode } from '@/lib/api/client';
import { useEffect } from 'react';
import type { AccessPage, ApiKey, AuditEvent, AutoAssignMode, Availability, Bot, Business, BusinessTypeId, DeletionRequest, Invite, Member, Role, SupportCategory } from '@/lib/api/types';
import { imageForm, refreshImages } from '@/lib/api/endpoints/account';
import { qk } from '@/lib/query-keys';
import { useScope } from '@/lib/session/scope-context';

/* Business-wide records. Scope headers are required, but these act on the business. */

export function useTenant() {
  const scope = useScope();
  return useQuery({
    queryKey: qk.tenant(scope, 'business'),
    queryFn: ({ signal }) => api<Business>('/tenant', { scope, signal }),
    staleTime: 60_000,
  });
}

export function useUpdateTenant() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name?: string; business_type?: BusinessTypeId; reply_target_hours?: number; auto_close_hours?: number; auto_assign?: AutoAssignMode }) =>
      api<Business>('/tenant', { method: 'PATCH', body, scope }),
    onSuccess: (b) => {
      qc.setQueryData(qk.tenant(scope, 'business'), b);
      qc.invalidateQueries({ queryKey: qk.me });
    },
    meta: { success: 'Business details saved' },
  });
}

/** The business's logo (v2). Shown in the switcher, so `me` refreshes too. */
export function useSetTenantLogo() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => api<{ logo_url: string }>('/tenant/logo', { method: 'PUT', body: imageForm(file), scope }),
    onSuccess: () => refreshImages(qc),
    meta: { success: 'Logo updated' },
  });
}

export function useRemoveTenantLogo() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<{ logo_url: null }>('/tenant/logo', { method: 'DELETE', scope }),
    onSuccess: () => refreshImages(qc),
    meta: { success: 'Logo removed' },
  });
}

/** A bot's picture (v2), in the requesting business. */
export function useSetBotAvatar() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => api<{ avatar_url: string }>(`/bots/${encodeURIComponent(id)}/avatar`, { method: 'PUT', body: imageForm(file), scope }),
    onSuccess: () => refreshImages(qc),
    meta: { success: 'Picture updated' },
  });
}

export function useRemoveBotAvatar() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<{ avatar_url: null }>(`/bots/${encodeURIComponent(id)}/avatar`, { method: 'DELETE', scope }),
    onSuccess: () => refreshImages(qc),
    meta: { success: 'Picture removed' },
  });
}

export function useLeaveTenant() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>('/tenant/leave', { method: 'POST', scope }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.me }),
  });
}

/* Deletion request --------------------------------------------------- */

/** The business's latest deletion request, or null when there was none. */
export function useDeletionRequest() {
  const scope = useScope();
  return useQuery({
    queryKey: qk.tenant(scope, 'deletion-request'),
    queryFn: ({ signal }) =>
      api<DeletionRequest>('/tenant/deletion-request', { scope, signal }).catch((e) => {
        if (hasCode(e, 'DELETION_REQUEST_NOT_FOUND')) return null;
        throw e;
      }),
  });
}

export function useRequestDeletion() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) => api<DeletionRequest>('/tenant/deletion-request', { method: 'POST', body: reason ? { reason } : {}, scope }),
    onSuccess: (r) => {
      qc.setQueryData(qk.tenant(scope, 'deletion-request'), r);
      qc.invalidateQueries({ queryKey: qk.tenant(scope, 'audit') });
    },
    meta: { success: 'Deletion requested. Truplexy will review it.' },
  });
}

export function useWithdrawDeletion() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<DeletionRequest>('/tenant/deletion-request', { method: 'DELETE', scope }),
    onSuccess: (r) => {
      qc.setQueryData(qk.tenant(scope, 'deletion-request'), r);
      qc.invalidateQueries({ queryKey: qk.tenant(scope, 'audit') });
    },
    meta: { success: 'Deletion request withdrawn' },
  });
}

/* Members ------------------------------------------------------------ */

export function useMembers(enabled = true) {
  const scope = useScope();
  return useQuery({
    queryKey: qk.tenant(scope, 'members'),
    queryFn: ({ signal }) => api<{ data: Member[] }>('/members', { scope, signal }).then((r) => r.data),
    staleTime: 60_000,
    enabled,
  });
}

export function useUpdateMember() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, ...body }: { userId: string; role?: Role; support_roles?: SupportCategory[]; availability?: Availability }) =>
      api<Member>(`/members/${encodeURIComponent(userId)}`, { method: 'PATCH', body, scope }),
    onSuccess: (_m, vars) => {
      qc.invalidateQueries({ queryKey: qk.tenant(scope, 'members') });
      if (vars.role) qc.invalidateQueries({ queryKey: qk.me });
    },
    meta: { success: 'Member updated' },
  });
}

/** Sets the signed-in member's own availability. */
export function useSetMyAvailability() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (availability: Availability) => api<Member>('/members/me', { method: 'PATCH', body: { availability }, scope }),
    onSuccess: (m) => {
      qc.setQueryData<Member[]>(qk.tenant(scope, 'members'), (list) => list?.map((x) => (x.user_id === m.user_id ? m : x)));
      qc.invalidateQueries({ queryKey: qk.tenant(scope, 'members') });
    },
  });
}

/** How often the dashboard tells the API it is open; a member counts as online for 15 minutes after. */
export const PRESENCE_MS = 120_000;

/**
 * Tells the API the signed-in member's dashboard is open: now, every couple of minutes while the tab is visible,
 * and whenever it comes back into view. Failures are ignored; an API without presence answers 404.
 */
export function usePresenceHeartbeat(enabled: boolean) {
  const scope = useScope();
  const qc = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let first = true;
    const beat = () => {
      if (stopped || document.visibilityState !== 'visible') return;
      void api<void>('/members/me/presence', { method: 'POST', scope })
        .then(() => {
          // A list loaded before the first beat shows you as inactive; read it again once.
          if (first) qc.invalidateQueries({ queryKey: qk.tenant(scope, 'members') });
          first = false;
        })
        .catch(() => {});
    };
    beat();
    const timer = window.setInterval(beat, PRESENCE_MS);
    document.addEventListener('visibilitychange', beat);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', beat);
    };
  }, [enabled, scope.tenant, scope.bot]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function useRemoveMember() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => api<void>(`/members/${encodeURIComponent(userId)}`, { method: 'DELETE', scope }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.tenant(scope, 'members') });
      qc.invalidateQueries({ queryKey: qk.tenant(scope, 'business') });
    },
    meta: { success: 'Member removed' },
  });
}

/* Invitations -------------------------------------------------------- */

export function useInvites(enabled = true) {
  const scope = useScope();
  return useQuery({
    queryKey: qk.tenant(scope, 'invites'),
    queryFn: ({ signal }) => api<{ data: Invite[] }>('/invites', { scope, signal }).then((r) => r.data),
    enabled,
  });
}

export function useCreateInvite() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { email: string; role: Role }) => api<Invite>('/invites', { method: 'POST', body, scope }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.tenant(scope, 'invites') });
      qc.invalidateQueries({ queryKey: qk.tenant(scope, 'business') });
    },
  });
}

export function useRevokeInvite() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/invites/${id}`, { method: 'DELETE', scope }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.tenant(scope, 'invites') });
      qc.invalidateQueries({ queryKey: qk.tenant(scope, 'business') });
    },
    meta: { success: 'Invitation cancelled' },
  });
}

/* Activity ----------------------------------------------------------- */

export function useAudit(enabled = true) {
  const scope = useScope();
  return useQuery({
    queryKey: qk.tenant(scope, 'audit'),
    queryFn: ({ signal }) => api<{ data: AuditEvent[] }>('/audit', { scope, signal }).then((r) => r.data),
    enabled,
  });
}

/** Who opened customers' data. `staff` keeps only Truplexy's own staff. */
export function useAccessLog(staff: boolean) {
  const scope = useScope();
  return useInfiniteQuery({
    queryKey: qk.tenant(scope, 'access-log', staff),
    queryFn: ({ pageParam, signal }) => api<AccessPage>('/access-log', { scope, signal, query: { staff: staff || undefined, cursor: pageParam } }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor,
  });
}

/* Bots --------------------------------------------------------------- */

export function useBots() {
  const scope = useScope();
  return useQuery({
    queryKey: qk.tenant(scope, 'bots'),
    queryFn: ({ signal }) => api<{ data: Bot[] }>('/bots', { scope, signal }).then((r) => r.data),
    staleTime: 60_000,
  });
}

export function useCreateBot() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { bot_id: string; name: string }) => api<Bot>('/bots', { method: 'POST', body, scope }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.tenant(scope) });
      qc.invalidateQueries({ queryKey: qk.me });
    },
    meta: { success: 'Bot created' },
  });
}

/* Chat API keys ------------------------------------------------------ */

export function useApiKeys(enabled = true) {
  const scope = useScope();
  return useQuery({
    queryKey: qk.tenant(scope, 'api-keys'),
    queryFn: ({ signal }) => api<{ data: ApiKey[] }>('/api-keys', { scope, signal }).then((r) => r.data),
    enabled,
  });
}

export function useCreateApiKey() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { bot_id: string; name: string; channel_id?: string }) => api<ApiKey>('/api-keys', { method: 'POST', body, scope }),
    onSuccess: (k) => {
      qc.invalidateQueries({ queryKey: qk.tenant(scope, 'api-keys') });
      if (k.channel_id) qc.invalidateQueries({ queryKey: qk.bot({ tenant: scope.tenant, bot: k.bot_id }, 'channels') });
    },
  });
}

export function useRevokeApiKey() {
  const scope = useScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/api-keys/${id}`, { method: 'DELETE', scope }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.tenant(scope, 'api-keys') });
      // Channels count their active keys, in every bot.
      qc.invalidateQueries({ predicate: (q) => q.queryKey[0] === 'bot' && q.queryKey[1] === scope.tenant && q.queryKey[3] === 'channels' });
    },
    meta: { success: 'Key revoked. It stops working within a minute.' },
  });
}
