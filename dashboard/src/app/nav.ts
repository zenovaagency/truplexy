import {
  BookOpen,
  Building2,
  Cpu,
  FileText,
  FlaskConical,
  Inbox,
  KeyRound,
  LayoutDashboard,
  type LucideIcon,
  Plug,
  Radio,
  Shapes,
  ScrollText,
  Settings,
  CircleUserRound,
  Ticket,
  UserRound,
  Users,
  Contact,
  Trash2,
  Wrench,
  BarChart3,
  Gauge,
  Package,
  ClipboardList,
  SlidersHorizontal,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import type { Permission } from '@/lib/api/types';
import type { Feature } from '@/lib/features';

/**
 * Page chunks, shared by the router (to render) and the sidebar (to
 * prefetch on hover), so a click after a hover is instant.
 */
export const pages = {
  overview: () => import('@/features/overview/OverviewPage'),
  tickets: () => import('@/features/tickets/TicketsPage'),
  customers: () => import('@/features/customers/CustomersPage'),
  products: () => import('@/features/products/ProductsPage'),
  queries: () => import('@/features/queries/QueriesPage'),
  properties: () => import('@/features/properties/PropertiesPage'),
  queryTypes: () => import('@/features/query-types/QueryTypesPage'),
  knowledge: () => import('@/features/knowledge/KnowledgePage'),
  draft: () => import('@/features/llm/draft'),
  usage: () => import('@/features/usage/UsagePage'),
  performance: () => import('@/features/performance/PerformancePage'),
  tools: () => import('@/features/tools/ToolsPage'),
  playground: () => import('@/features/playground/PlaygroundPage'),
  integrations: () => import('@/features/integrations/IntegrationsPage'),
  apiKeys: () => import('@/features/api-keys/ApiKeysPage'),
  logs: () => import('@/features/logs/LogsPage'),
  team: () => import('@/features/team/TeamPage'),
  settings: () => import('@/features/settings/SettingsLayout'),
  account: () => import('@/features/account/AccountPage'),
  platform: () => import('@/features/platform/PlatformPages'),
};

export interface NavItem {
  id: string;
  label: string;
  /** Path inside the business scope, or absolute for platform pages. */
  path: string;
  icon: LucideIcon;
  permission?: Permission;
  /** Two-key shortcut after "g". */
  key?: string;
  prefetch?: () => Promise<unknown>;
  keywords?: string[];
  /** The platform Performance page: hidden once this server has answered 404 for its endpoint. */
  needs?: 'platform';
  /** Shown once the API serves this feature (lib/features.ts). */
  feature?: Feature;
}

export interface NavSection {
  label: string;
  /** Shown in the top navigation's section pill. */
  icon: LucideIcon;
  items: NavItem[];
}

export const BUSINESS_NAV: NavSection[] = [
  {
    label: 'Home',
    icon: LayoutDashboard,
    items: [
      { id: 'overview', label: 'Overview', path: 'overview', icon: LayoutDashboard, permission: 'usage.read', key: 'o', prefetch: pages.overview, keywords: ['dashboard', 'stats', 'usage', 'metrics'] },
      { id: 'usage', label: 'Usage', path: 'usage', icon: BarChart3, permission: 'usage.read', key: 'u', prefetch: pages.usage, keywords: ['costs', 'replies', 'spend', 'limits', 'plan', 'model', 'billing'] },
    ],
  },
  {
    label: 'Support',
    icon: Inbox,
    items: [
      { id: 'tickets', label: 'Tickets', path: 'tickets', icon: Inbox, permission: 'tickets.read', key: 't', prefetch: pages.tickets, keywords: ['inbox', 'support', 'conversations', 'handoffs'] },
      { id: 'customers', label: 'Customers', path: 'customers', icon: UserRound, permission: 'customers.read', key: 'c', prefetch: pages.customers, keywords: ['people', 'contacts', 'visitors', 'email', 'users'] },
      { id: 'queries', label: 'Queries', path: 'queries', icon: ClipboardList, permission: 'queries.read', key: 'q', prefetch: pages.queries, feature: 'queries', keywords: ['requests', 'payments', 'orders', 'delivery', 'refunds', 'cases', 'forms', 'query types', 'types', 'statuses'] },
    ],
  },
  {
    label: 'Knowledge',
    icon: BookOpen,
    items: [
      { id: 'knowledge', label: 'Knowledge base', path: 'knowledge', icon: BookOpen, permission: 'knowledge.read', key: 'k', prefetch: pages.knowledge, keywords: ['documents', 'articles', 'upload', 'rag'] },
      { id: 'products', label: 'Products', path: 'products', icon: Package, permission: 'products.read', key: 'r', prefetch: pages.products, feature: 'products', keywords: ['catalog', 'inventory', 'prices', 'stock', 'import', 'csv', 'shop'] },
      { id: 'properties', label: 'Properties', path: 'properties', icon: SlidersHorizontal, permission: 'properties.read', key: 'f', prefetch: pages.properties, feature: 'properties', keywords: ['custom fields', 'fields', 'attributes', 'customer data'] },
    ],
  },
  {
    label: 'AI',
    icon: Sparkles,
    items: [
      { id: 'tools', label: 'Tools', path: 'tools', icon: Wrench, permission: 'tools.read', key: 'w', prefetch: pages.tools, keywords: ['functions', 'api', 'actions'] },
      { id: 'playground', label: 'Playground', path: 'playground', icon: FlaskConical, permission: 'playground.run', key: 'p', prefetch: pages.playground, keywords: ['chat', 'test', 'try'] },
    ],
  },
  {
    label: 'Connect',
    icon: Plug,
    items: [
      { id: 'integrations', label: 'Integrations', path: 'integrations', icon: Plug, permission: 'integrations.read', key: 'i', prefetch: pages.integrations, keywords: ['channels', 'whatsapp', 'telegram', 'discord', 'shopify', 'wordpress', 'webhook', 'guides', 'chat widget', 'appearance'] },
      { id: 'api-keys', label: 'API keys', path: 'api-keys', icon: KeyRound, permission: 'integrations.read', key: 'a', prefetch: pages.apiKeys, keywords: ['chat key', 'token', 'credentials'] },
    ],
  },
  {
    label: 'Business',
    icon: Building2,
    items: [
      { id: 'team', label: 'Team', path: 'team', icon: Users, permission: 'members.read', key: 'm', prefetch: pages.team, keywords: ['members', 'invite', 'roles'] },
      { id: 'logs', label: 'Logs', path: 'logs', icon: ScrollText, permission: 'audit.read', key: 'h', prefetch: pages.logs, keywords: ['audit', 'activity', 'history'] },
      { id: 'settings', label: 'Settings', path: 'settings', icon: Settings, permission: 'members.read', key: 's', prefetch: pages.settings, keywords: ['business', 'plan', 'bots', 'backup'] },
      { id: 'account', label: 'Account', path: 'account', icon: CircleUserRound, key: 'e', prefetch: pages.account, keywords: ['profile', 'email', 'password', 'name', 'reset password', 'sign in', 'login'] },
    ],
  },
];

export const PLATFORM_NAV: NavSection[] = [
  {
    label: 'Platform',
    icon: ShieldCheck,
    items: [
      { id: 'p-overview', label: 'Overview', path: '/platform/overview', icon: LayoutDashboard, prefetch: pages.platform },
      { id: 'p-businesses', label: 'Businesses', path: '/platform/businesses', icon: Building2, prefetch: pages.platform },
      { id: 'p-deletions', label: 'Deletions', path: '/platform/deletions', icon: Trash2, prefetch: pages.platform, keywords: ['delete', 'restore', 'requests'] },
      { id: 'p-users', label: 'Users', path: '/platform/users', icon: UserRound, prefetch: pages.platform },
      { id: 'p-customers', label: 'Customers', path: '/platform/customers', icon: Contact, prefetch: pages.platform, keywords: ['people', 'contacts', 'visitors', 'email'] },
      { id: 'p-tickets', label: 'Tickets', path: '/platform/tickets', icon: Ticket, prefetch: pages.platform },
      { id: 'p-channels', label: 'Channels', path: '/platform/channels', icon: Radio, prefetch: pages.platform, keywords: ['discord', 'whatsapp', 'website', 'disable'] },
    ],
  },
  {
    label: 'Catalog',
    icon: Cpu,
    items: [
      { id: 'p-models', label: 'Models', path: '/platform/models', icon: Cpu, prefetch: pages.platform },
      { id: 'p-templates', label: 'Prompt templates', path: '/platform/templates', icon: FileText, prefetch: pages.platform },
      { id: 'p-channel-types', label: 'Channel types', path: '/platform/channel-types', icon: Shapes, prefetch: pages.platform },
      { id: 'p-tools', label: 'Tools', path: '/platform/tools', icon: Wrench, prefetch: pages.platform },
      { id: 'p-usage', label: 'Usage', path: '/platform/usage', icon: BarChart3, prefetch: pages.platform },
      { id: 'p-performance', label: 'Performance', path: '/platform/performance', icon: Gauge, prefetch: pages.performance, needs: 'platform', keywords: ['latency', 'errors', 'requests', 'load', 'slow', '5xx'] },
    ],
  },
];
