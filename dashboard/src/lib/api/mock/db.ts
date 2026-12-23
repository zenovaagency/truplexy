import type { MetaCatalog,
  ApiKey,
  AuditEvent,
  BillingAddon,
  BotConfig,
  Channel,
  WidgetSettings,
  Customer,
  BusinessTypeId,
  DeletionRequest,
  Invite,
  KnowledgeDocument,
  KnowledgeSuggestion,
  LedgerEntry,
  Limits,
  PlanId,
  PlatformChannelType,
  PlatformModel,
  PlatformTemplate,
  PlaygroundConversation,
  Role,
  Subscription,
  Ticket,
  TicketMessage,
  TenantDeletion,
  TicketReply,
  Tool,
  Webhook,
  WorkspaceVersion,
  AutoAssignMode,
  Availability,
  SupportCategory,
} from '@/lib/api/types';
import type { MockProperty } from './properties';
import type { MockImport, MockProduct } from './products';
import type { MockQuery, MockQueryType } from './queries';
import type { MockSite } from './sites';

/** The mock API's whole state. Kept in localStorage so a reload keeps your edits. */
export interface MockUser {
  id: string;
  email: string;
  name: string;
  platform_admin: boolean;
  created_at: string;
  last_seen_at?: string;
  /** A small data URL in demo mode. */
  avatar_url?: string;
  /** Absent means active. */
  status?: 'active' | 'disabled' | 'deleted';
  disabled_at?: string;
  deleted_at?: string;
}

export interface MockTenant {
  id: string;
  name: string;
  business_type: BusinessTypeId;
  plan: PlanId;
  status: 'active' | 'suspended';
  created_at: string;
  reply_target_hours: number;
  /** 0 or absent: open tickets never close on their own. */
  auto_close_hours?: number;
  limit_overrides: Partial<Limits>;
  replies_this_month: number;
  tokens_this_month: number;
  /** USD. */
  balance: number;
  /** Every extra-token purchase, newest first. */
  addons: BillingAddon[];
  /** Every change to the balance, newest first. */
  ledger: LedgerEntry[];
  /** Set while the business is deleted and not purged yet. */
  deleted_at?: string;
  logo_url?: string;
  /** The Paddle subscription, once one is started. */
  subscription?: Subscription;
  /** How new tickets are assigned; absent is category. */
  auto_assign?: AutoAssignMode;
}

export interface MockMembership {
  tenant_id: string;
  user_id: string;
  role: Role;
  joined_at: string;
  /** Absent or [] is general support. */
  support_roles?: SupportCategory[];
  /** Absent is available. */
  availability?: Availability;
  last_active_at?: string;
  /** A seeded teammate who always counts as having the dashboard open, so demo tickets have someone to go to. */
  demo_active?: boolean;
}

export interface MockBot {
  tenant_id: string;
  id: string;
  name: string;
  kb_version: number;
  created_at: string;
  avatar_url?: string;
}

/** The stored bot also holds its system prompt, which the API never sends to businesses. */
export type MockBotConfig = BotConfig & { promptTemplateId?: string; promptVariables?: Record<string, string>; prompt?: string };

export interface MockWorkspace {
  tenant_id: string;
  bot_id: string;
  name: string;
  bot: MockBotConfig;
  revision: number;
  updated_at?: string;
  history: (Omit<WorkspaceVersion, 'bot'> & { bot: MockBotConfig })[];
}

/** A catalog model as stored: the effective markup and billed prices are worked out on the way out. */
export type MockModel = Omit<
  PlatformModel,
  'bots' | 'effective_fee_percent' | 'effective_commission_percent' | 'billed_input_price_per_mtok' | 'billed_output_price_per_mtok'
>;

export type MockInvite = Invite & { tenant_id: string; token: string };
export type MockAudit = AuditEvent & { tenant_id: string };
export type MockDoc = KnowledgeDocument & {
  tenant_id: string;
  bot_id: string;
  content: string;
  sha256?: string;
  /** A new version of the file, registered and read on the next /process. */
  replacement?: { filename: string; size: number; sha256: string };
};
/** A suggestion learned from a closed ticket. `ticket_subject` is read from the ticket on the way out. */
export type MockSuggestion = Omit<KnowledgeSuggestion, 'ticket_subject' | 'status'> & {
  tenant_id: string;
  bot_id: string;
  status: 'ready' | 'accepted' | 'dismissed';
  /** 'review' when the team queued it with Review closed tickets. */
  origin?: 'review';
};
export type MockTool = Tool & { id: string; tenant_id: string; disabled: boolean; calls: number; errors: number };
/** `channel_name` and `channel_type` are stored only once the channel is deleted; otherwise they're read from it. */
export type MockTicket = Omit<Ticket, 'needs_reply' | 'keep_open' | 'auto_close_at'> & { tenant_id: string; bot_id: string; keep_open?: boolean; /** Read for a suggestion by a review or Train bot. */ kb_reviewed?: boolean };
/** Counts, the type's label, `active` and the effective auto-close time are worked out on the way out. */
export type MockChannel = Omit<Channel, 'type_label' | 'active' | 'open_tickets' | 'tickets' | 'api_keys' | 'auto_close_hours' | 'effective_auto_close_hours'> & {
  auto_close_hours?: number | null;
};
/** Counts are worked out on the way out. */
export type { MockProperty } from './properties';
export type { MockImport, MockProduct } from './products';
export type { MockQuery, MockQueryType } from './queries';
export type { MockSite } from './sites';

export type MockCustomer = Omit<Customer, 'conversations' | 'tickets' | 'open_tickets' | 'masked_properties'>;
export type MockChannelType = Omit<PlatformChannelType, 'channels' | 'auto_close_hours'> & { auto_close_hours?: number | null };

export interface MockConversation {
  id: string;
  tenant_id: string;
  bot_id: string;
  channel: string;
  /** The bot's channel it started on. */
  channel_id?: string;
  /** The customer it was started for (v2). */
  customer_id?: string;
  title: string;
  status: 'open' | 'handoff';
  created_at: string;
  updated_at: string;
  messages: TicketMessage[];
}

export interface MockDb {
  version: number;
  seededAt: number;
  currentUserId: string;
  users: MockUser[];
  tenants: MockTenant[];
  memberships: MockMembership[];
  invites: MockInvite[];
  bots: MockBot[];
  workspaces: MockWorkspace[];
  apiKeys: ApiKey[];
  audit: MockAudit[];
  documents: MockDoc[];
  /** Suggestions learned from closed tickets (v2). */
  suggestions: MockSuggestion[];
  /** Websites bots learn from (v2). Absent until one is added. */
  sites?: MockSite[];
  tools: MockTool[];
  tickets: MockTicket[];
  /** When each member was last auto-assigned, by `<tenant>|<category or *>|<user>`. */
  rotation?: Record<string, string>;
  conversations: MockConversation[];
  replies: Record<string, TicketReply[]>;
  webhooks: Record<string, Webhook & { secret: string }>;
  models: MockModel[];
  /** Platform settings. `vision_model` is what a platform admin set; "" = nothing. */
  settings: { vision_model: string };
  templates: Omit<PlatformTemplate, 'bots'>[];
  playground: Record<string, PlaygroundConversation>;
  deletionRequests: DeletionRequest[];
  /** `restorable` is worked out on the way out. */
  deletions: Omit<TenantDeletion, 'restorable'>[];
  channelTypes: MockChannelType[];
  channels: MockChannel[];
  /** Whether a Shopify channel shows its chat window, and when the demo store "saw" it, by channel ID. */
  channelWidgets?: Record<string, { enabled: boolean; saved_at: number }>;
  /** Connected WhatsApp numbers, by channel ID. The demo has no Meta, so the webhook "checks in" a few seconds after connecting. */
  whatsappNumbers?: Record<string, MockWhatsAppNumber>;
  /** Connected Facebook Pages (Messenger) and Instagram accounts, by channel ID; their webhook "checks in" like WhatsApp's. */
  metaAccounts?: Record<string, MockMetaAccount>;
  /** Each bot's chat widget (one look for every place it is shown), by `<tenant>/<bot>`. Absent until one is saved. */
  botWidgets?: Record<string, { settings: WidgetSettings; picture_url: string }>;
  customers: MockCustomer[];
  properties: MockProperty[];
  products: MockProduct[];
  productImports: MockImport[];
  /** By tenant/bot. */
  metaCatalogs?: Record<string, MetaCatalog>;
  queryTypes: MockQueryType[];
  queries: MockQuery[];
}

export const DB_VERSION = 18;
const KEY = 'truplexy.mock.db';

export function loadDb(seed: () => MockDb): MockDb {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const db = JSON.parse(raw) as MockDb;
      // Sample data is relative to when it was made; refresh it daily so it stays current.
      if (db.version === DB_VERSION && Date.now() - db.seededAt < 86_400_000) return db;
    }
  } catch {
    /* corrupt or blocked: start over */
  }
  const db = seed();
  saveDb(db);
  return db;
}

let saveTimer = 0;
let pending: MockDb | null = null;

function flush() {
  clearTimeout(saveTimer);
  if (!pending) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(pending));
  } catch {
    /* quota or blocked: the state lives for this page only */
  }
  pending = null;
}

// A change made just before the page navigates away (e.g. Connect's redirect) is still saved.
if (typeof window !== 'undefined') window.addEventListener('pagehide', flush);

export function saveDb(db: MockDb) {
  pending = db;
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(flush, 50);
}

export function clearDb() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export const wsKey = (t: string, b: string) => `${t}/${b}`;

export interface MockWhatsAppNumber {
  phone_number_id: string;
  waba_id: string;
  display_phone: string;
  verified_name: string;
  verify_token: string;
  connected_at: number;
}

export interface MockMetaAccount {
  provider: 'messenger' | 'instagram';
  page_id: string;
  account_id: string;
  account_name: string;
  username?: string;
  verify_token: string;
  connected_at: number;
}

export const hex = (n = 32) => Array.from(crypto.getRandomValues(new Uint8Array(n / 2)), (b) => b.toString(16).padStart(2, '0')).join('');
export const newId = (prefix: string) => `${prefix}_${hex(32)}`;
export const nowIso = () => new Date().toISOString();
