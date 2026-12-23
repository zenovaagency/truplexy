import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { api, isApiError } from '@/lib/api/client';
import type {
  AccessPage,
  Business,
  DeletionRequest,
  LedgerEntry,
  Limits,
  PlanId,
  PlatformBusiness,
  PlatformChannel,
  PlatformChannelType,
  PerformanceStats,
  PlatformCustomer,
  PlatformBusinessDetail,
  PlatformModel,
  PlatformFunnel,
  PlatformOverview,
  PlatformSettings,
  PlatformTemplate,
  PlatformTicket,
  PlatformTool,
  PlatformUsageRow,
  PlatformUser,
  PlatformUserDetail,
  PlatformUserInput,
  PlatformUserPatch,
  PlatformUserQuery,
  TenantDeletion,
  TicketPriority,
  TicketStatus,
} from '@/lib/api/types';
import type { Range } from './stats';
import { trackAvailability } from '@/lib/performance';
import { qk } from '@/lib/query-keys';

/* Platform administration: a platform admin's token, no scope headers. */

export function usePlatformOverview() {
  return useQuery({
    queryKey: qk.platform('overview'),
    queryFn: ({ signal }) => api<PlatformOverview>('/platform/overview', { signal }),
  });
}

export function usePlatformFunnel(days = 30) {
  return useQuery({
    queryKey: qk.platform('funnel', days),
    queryFn: ({ signal }) => api<PlatformFunnel>(`/platform/funnel?days=${days}`, { signal }),
  });
}

export function usePlatformTenants() {
  return useQuery({
    queryKey: qk.platform('tenants'),
    queryFn: ({ signal }) => api<{ data: PlatformBusiness[] }>('/platform/tenants', { signal }).then((r) => r.data),
  });
}

export function usePlatformTenantDetail(id: string | null) {
  return useQuery({
    queryKey: qk.platform('tenant', id),
    queryFn: ({ signal }) => api<PlatformBusinessDetail>(`/platform/tenants/${id}/detail`, { signal }),
    enabled: Boolean(id),
  });
}

export function useUpdatePlatformTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: { plan?: PlanId; status?: 'active' | 'suspended'; limits?: Partial<Limits> } }) =>
      api<Business>(`/platform/tenants/${id}`, { method: 'PATCH', body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.platform() });
      qc.invalidateQueries({ queryKey: ['tenant'] });
    },
    meta: { success: 'Business updated' },
  });
}

export function useAdjustBalance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, amount, note }: { id: string; amount: number; note: string }) =>
      api<{ entry: LedgerEntry; balance: number }>(`/platform/tenants/${id}/balance`, { method: 'POST', body: { amount, note } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.platform() });
      qc.invalidateQueries({ queryKey: ['tenant'] });
    },
    meta: { success: 'Balance updated' },
  });
}

/* Deletion ------------------------------------------------------------ */

/** Deleting or restoring a business changes lists, counts and people's businesses. */
function useInvalidateDeletion() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: qk.platform() });
    qc.invalidateQueries({ queryKey: qk.me });
    qc.invalidateQueries({ queryKey: ['tenant'] });
  };
}

export function useDeleteTenant() {
  const invalidate = useInvalidateDeletion();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api<TenantDeletion>(`/platform/tenants/${id}`, { method: 'DELETE', body: reason ? { reason } : {} }),
    onSuccess: invalidate,
    meta: { success: 'Business deleted. It can be restored for 30 days.' },
  });
}

export function useRestoreTenant() {
  const invalidate = useInvalidateDeletion();
  return useMutation({
    mutationFn: (id: string) => api<Business>(`/platform/tenants/${id}/restore`, { method: 'POST' }),
    onSuccess: invalidate,
    meta: { success: 'Business restored' },
  });
}

export function useDeletedTenants() {
  return useQuery({
    queryKey: qk.platform('deleted-tenants'),
    queryFn: ({ signal }) => api<{ data: TenantDeletion[] }>('/platform/deleted-tenants', { signal }).then((r) => r.data),
  });
}

export type DeletionRequestFilter = DeletionRequest['status'] | 'all';

export function usePlatformDeletionRequests(status: DeletionRequestFilter = 'pending') {
  return useQuery({
    queryKey: qk.platform('deletion-requests', status),
    queryFn: ({ signal }) => api<{ data: DeletionRequest[] }>('/platform/deletion-requests', { signal, query: { status } }).then((r) => r.data),
    placeholderData: (prev) => prev,
  });
}

export function useApproveDeletion() {
  const invalidate = useInvalidateDeletion();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) =>
      api<TenantDeletion>(`/platform/deletion-requests/${id}/approve`, { method: 'POST', body: note ? { note } : {} }),
    onSuccess: invalidate,
    meta: { success: 'Request approved. The business is deleted and can be restored for 30 days.' },
  });
}

export function useRejectDeletion() {
  const invalidate = useInvalidateDeletion();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) =>
      api<DeletionRequest>(`/platform/deletion-requests/${id}/reject`, { method: 'POST', body: note ? { note } : {} }),
    onSuccess: invalidate,
    meta: { success: 'Request rejected' },
  });
}

/* Accounts -------------------------------------------------------------- */

/**
 * Fills the fields an API that predates account management leaves out, so a
 * page never reads `undefined.tone` or `undefined.length` while rendering.
 */
function normalizeUser<T extends Partial<PlatformUser>>(u: T): T & Pick<PlatformUser, 'name' | 'status' | 'memberships'> {
  return {
    ...u,
    name: u.name ?? '',
    status: u.status ?? (u.deleted_at ? 'deleted' : u.disabled_at ? 'disabled' : 'active'),
    memberships: u.memberships ?? [],
  };
}

export function usePlatformUsers(params: Omit<PlatformUserQuery, 'cursor'>) {
  return useInfiniteQuery({
    queryKey: qk.platform('users', 'list', params),
    queryFn: ({ pageParam, signal }) =>
      api<{ data?: PlatformUser[]; next_cursor?: string }>('/platform/users', { signal, query: { limit: 50, ...params, cursor: pageParam } }).then((r) => ({
        data: (r.data ?? []).map(normalizeUser),
        next_cursor: r.next_cursor,
      })),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor,
    placeholderData: keepPreviousData,
  });
}

/** One account with the last 50 things its person did. Finds deleted accounts too. */
export function usePlatformUser(id: string | undefined) {
  return useQuery({
    queryKey: qk.platform('users', 'detail', id),
    queryFn: ({ signal }) =>
      api<PlatformUserDetail>(`/platform/users/${id}`, { signal }).then((u) => ({ ...normalizeUser(u), activity: u.activity ?? [] })),
    enabled: Boolean(id),
  });
}

/** Creates the account and emails the person a link to set it up. */
export function useCreatePlatformUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PlatformUserInput) => api<PlatformUser>('/platform/users', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.platform('users') }),
    meta: { success: 'Invitation sent' },
  });
}

export function useUpdatePlatformUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: PlatformUserPatch & { id: string }) => api<PlatformUser>(`/platform/users/${id}`, { method: 'PATCH', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.platform('users') }),
  });
}

/** Deletes the account, takes it out of every business and unassigns its open tickets. */
export function useDeletePlatformUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/platform/users/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.platform('users') }),
    meta: { success: 'Account deleted' },
  });
}

export interface PlatformTicketQuery {
  tenant?: string;
  view?: 'all' | 'open' | 'needs_reply' | 'escalated';
  status?: TicketStatus;
  priority?: TicketPriority;
  channel_type?: string;
}

export function usePlatformTickets(params: PlatformTicketQuery) {
  return useInfiniteQuery({
    queryKey: qk.platform('tickets', params),
    queryFn: ({ pageParam, signal }) =>
      api<{ data: PlatformTicket[]; next_before?: string }>('/platform/tickets', { signal, query: { ...params, before: pageParam } }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_before,
  });
}

export interface PlatformCustomerQuery {
  tenant?: string;
  bot?: string;
  q?: string;
  /** 1–200, default 50. */
  limit?: number;
}

export function usePlatformCustomers(params: PlatformCustomerQuery) {
  return useInfiniteQuery({
    queryKey: qk.platform('customers', params),
    queryFn: ({ pageParam, signal }) =>
      api<{ data: PlatformCustomer[]; next_cursor?: string }>('/platform/customers', { signal, query: { ...params, cursor: pageParam } }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor,
    placeholderData: keepPreviousData,
  });
}

export function usePlatformAccessLog(params: { staff?: boolean; tenant?: string }) {
  return useInfiniteQuery({
    queryKey: qk.platform('access-log', params),
    queryFn: ({ pageParam, signal }) => api<AccessPage>('/platform/access-log', { signal, query: { ...params, cursor: pageParam } }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor,
  });
}

export function usePlatformTools(tenant?: string) {
  return useQuery({
    queryKey: qk.platform('tools', tenant),
    queryFn: ({ signal }) => api<{ data: PlatformTool[] }>('/platform/tools', { signal, query: { tenant } }).then((r) => r.data),
  });
}

export function useTogglePlatformTool() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, disabled }: { id: string; disabled: boolean }) =>
      api<{ id: string; disabled: boolean }>(`/platform/tools/${id}`, { method: 'PATCH', body: { disabled } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.platform('tools') }),
  });
}

export function usePlatformUsage(range: Range, group: 'tenant' | 'model' | 'day') {
  return useQuery({
    queryKey: qk.platform('usage', range, group),
    queryFn: ({ signal }) =>
      api<{ from: string; to: string; group: string; data: PlatformUsageRow[] }>('/platform/usage', { signal, query: { ...range, group } }),
    placeholderData: (prev) => prev,
  });
}

/* Model catalog -------------------------------------------------------- */

export function usePlatformModels() {
  return useQuery({
    queryKey: qk.platform('models'),
    queryFn: ({ signal }) => api<{ models: PlatformModel[] }>('/platform/models', { signal }).then((r) => r.models),
  });
}

/** The fields an admin sets. Leave out both prices on create and the API reads them from OpenRouter. */
export type ModelInput = Omit<
  PlatformModel,
  | 'created_at'
  | 'updated_at'
  | 'bots'
  | 'pricing_synced_at'
  | 'effective_fee_percent'
  | 'effective_commission_percent'
  | 'billed_input_price_per_mtok'
  | 'billed_output_price_per_mtok'
  | 'supports_vision'
> & {
  /** Leave out on create and the API reads it from OpenRouter. */
  supports_vision?: boolean;
};

/** A model that can read pictures changes whether the playground offers them: ask again next time. */
const refreshPictureConfig = (qc: QueryClient) => qc.invalidateQueries({ predicate: (q) => q.queryKey.at(-1) === 'attachment-config' });

export function useSavePlatformModel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ existing, body }: { existing: boolean; body: Partial<ModelInput> }) =>
      existing
        ? api<PlatformModel>(`/platform/models/${encodeURIComponent(body.id!)}`, {
            method: 'PATCH',
            body: Object.fromEntries(Object.entries(body).filter(([k]) => k !== 'id')),
          })
        : api<PlatformModel>('/platform/models', { method: 'POST', body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.platform('models') });
      refreshPictureConfig(qc);
    },
    meta: { success: 'Model saved' },
  });
}

export function useRefreshModelPricing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<PlatformModel>(`/platform/models/${encodeURIComponent(id)}/refresh-pricing`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.platform('models') }),
    meta: { success: 'Prices read from OpenRouter' },
  });
}

export function useRefreshAllPricing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<{ models: PlatformModel[]; failed: { id: string; error: string }[] }>('/platform/models/refresh-pricing', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.platform('models') }),
  });
}

/* Platform settings ------------------------------------------------------ */

/** The settings, or null from an API that predates them (404): there is nothing to change then. */
export function usePlatformSettings() {
  return useQuery({
    queryKey: qk.platform('settings'),
    queryFn: async ({ signal }) => {
      try {
        return await api<PlatformSettings>('/platform/settings', { signal });
      } catch (e) {
        if (isApiError(e) && e.status === 404) return null;
        throw e;
      }
    },
    retry: false,
  });
}

/** Set the vision model to an OpenRouter model ID, or null to go back to the server's LLM_VISION_MODEL. */
export function useUpdatePlatformSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vision_model: string | null) => api<PlatformSettings>('/platform/settings', { method: 'PATCH', body: { vision_model } }),
    onSuccess: (data) => {
      qc.setQueryData(qk.platform('settings'), data);
      refreshPictureConfig(qc);
    },
    meta: { success: 'Vision model saved' },
  });
}

/* Prompt templates ------------------------------------------------------ */

export function usePlatformTemplates() {
  return useQuery({
    queryKey: qk.platform('templates'),
    queryFn: ({ signal }) => api<{ templates: PlatformTemplate[]; own_prompt_bots: number }>('/platform/prompt-templates', { signal }),
  });
}

export type TemplateInput = Pick<PlatformTemplate, 'name' | 'body' | 'description' | 'variables' | 'business_types' | 'status' | 'is_default'>;

export function useSavePlatformTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Partial<TemplateInput> }) =>
      id
        ? api<PlatformTemplate>(`/platform/prompt-templates/${id}`, { method: 'PATCH', body })
        : api<PlatformTemplate>('/platform/prompt-templates', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.platform('templates') }),
    meta: { success: 'Template saved' },
  });
}

/* Channels -------------------------------------------------------------- */

export function usePlatformChannelTypes() {
  return useQuery({
    queryKey: qk.platform('channel-types'),
    queryFn: ({ signal }) => api<{ data: PlatformChannelType[] }>('/platform/channel-types', { signal }).then((r) => r.data),
  });
}

export type ChannelTypeInput = Pick<PlatformChannelType, 'id' | 'label' | 'description' | 'icon' | 'status' | 'sort_order' | 'auto_close_hours'>;

export function useSavePlatformChannelType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ existing, body }: { existing: boolean; body: ChannelTypeInput }) => {
      const { id, ...rest } = body;
      return existing
        ? api<PlatformChannelType>(`/platform/channel-types/${encodeURIComponent(id)}`, { method: 'PATCH', body: rest })
        : api<PlatformChannelType>('/platform/channel-types', { method: 'POST', body });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.platform('channel-types') });
      qc.invalidateQueries({ queryKey: qk.platform('channels') });
      // Businesses' offered types follow the catalog, and their channels show the type's label and auto-close time.
      qc.invalidateQueries({ predicate: (q) => q.queryKey[0] === 'bot' && (q.queryKey[3] === 'channel-types' || q.queryKey[3] === 'channels') });
    },
    meta: { success: 'Channel type saved' },
  });
}

export interface PlatformChannelQuery {
  tenant?: string;
  type?: string;
  status?: 'active' | 'disabled';
}

export function usePlatformChannels(params: PlatformChannelQuery) {
  return useQuery({
    queryKey: qk.platform('channels', params),
    queryFn: ({ signal }) => api<{ data: PlatformChannel[] }>('/platform/channels', { signal, query: { ...params } }).then((r) => r.data),
    placeholderData: (prev) => prev,
  });
}

export function useTogglePlatformChannel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, disabled }: { id: string; disabled: boolean }) =>
      api<PlatformChannel>(`/platform/channels/${id}`, { method: 'PATCH', body: { disabled } }),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: qk.platform('channels') });
      qc.invalidateQueries({ queryKey: ['bot', c.tenant_id, c.bot_id, 'channels'] });
    },
  });
}

/** The same body as the business page with scope "platform", plus the busiest businesses. Takes no scope. */
export function usePlatformPerformance(range: Range) {
  return useQuery({
    queryKey: qk.platform('performance', range),
    queryFn: ({ signal }) => trackAvailability('platform', () => api<PerformanceStats>('/platform/performance', { signal, query: { ...range } })),
    placeholderData: (prev) => prev,
    staleTime: 60_000,
  });
}
