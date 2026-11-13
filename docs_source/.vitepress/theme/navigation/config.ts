import type { NavigationTextKey } from './text';
export type NavigationAccess = {
  imageStudio: boolean;
  video: boolean;
  agents: boolean;
  internalMember: boolean;
  subscription: boolean;
  iconLibrary: boolean;
};
type EntryBase = {
  id: string;
  label: NavigationTextKey;
  description?: NavigationTextKey;
  icon?: NavigationIconName;
  badge?: 'Beta';
  access?: keyof NavigationAccess;
};
export type NavigationEntry = EntryBase &
  ({ href: string; action?: never } | { action: 'endpoints'; href?: never });
export type NavigationGroup = {
  id: string;
  title?: NavigationTextKey;
  items: NavigationEntry[];
};
export type NavigationRoute = EntryBase &
  (
    | { href: string; groups?: never; footer?: never }
    | { href?: never; groups: NavigationGroup[]; footer?: NavigationEntry[] }
  );
export type NavigationIconName =
  | 'models'
  | 'agent'
  | 'library'
  | 'insurance'
  | 'subscription'
  | 'chat'
  | 'image'
  | 'video'
  | 'quickstart'
  | 'docs'
  | 'endpoints'
  | 'integration'
  | 'skills'
  | 'blog'
  | 'content'
  | 'campaign'
  | 'roadmap'
  | 'help'
  | 'icons'
  | 'zenmux';
const ROUTES: NavigationRoute[] = [
  {
    id: 'studio',
    label: 'studio',
    groups: [
      {
        id: 'studio',
        items: [
          {
            id: 'studio-chat',
            label: 'chat',
            description: 'chatDescription',
            icon: 'chat',
            href: '/platform/chat?newChat=true',
          },
          {
            id: 'studio-image',
            label: 'image',
            description: 'imageDescription',
            icon: 'image',
            href: '/platform/image',
            access: 'imageStudio',
          },
          {
            id: 'studio-video',
            label: 'video',
            description: 'videoDescription',
            icon: 'video',
            href: '/platform/video',
            access: 'video',
          },
          {
            id: 'studio-agents',
            label: 'agents',
            badge: 'Beta',
            description: 'agentStudioDescription',
            icon: 'agent',
            href: '/platform/agents',
            access: 'agents',
          },
          {
            id: 'studio-library',
            label: 'library',
            description: 'libraryStudioDescription',
            icon: 'library',
            href: '/platform/materials',
            access: 'internalMember',
          },
        ],
      },
    ],
  },
  { id: 'models', label: 'models', href: '/models' },
  { id: 'agents', label: 'agents', href: '/agents', access: 'internalMember' },
  {
    id: 'products',
    label: 'products',
    groups: [
      {
        id: 'products-pricing',
        title: 'productsPricing',
        items: [
          {
            id: 'pricing-models',
            label: 'models',
            description: 'modelPricingDescription',
            icon: 'models',
            href: '/pricing/pay-as-you-go',
          },
          {
            id: 'pricing-agents',
            label: 'agents',
            badge: 'Beta',
            description: 'agentPricingDescription',
            icon: 'agent',
            href: '/pricing/agents',
            access: 'internalMember',
          },
          {
            id: 'pricing-library',
            label: 'library',
            description: 'libraryPricingDescription',
            icon: 'library',
            href: '/asset-library',
            access: 'internalMember',
          },
          {
            id: 'pricing-insurance',
            label: 'insurance',
            description: 'insuranceDescription',
            icon: 'insurance',
            href: '/docs/guide/observability/insurance.html',
          },
        ],
      },
      {
        id: 'subscriptions',
        title: 'subscriptionsBenefits',
        items: [
          {
            id: 'pricing-subscription',
            label: 'subscription',
            description: 'subscriptionDescription',
            icon: 'subscription',
            href: '/pricing/subscription',
          },
        ],
      },
    ],
    footer: [
      {
        id: 'pricing-overview',
        label: 'pricingOverview',
        href: '/pricing/overview',
      },
      {
        id: 'pricing-promotions',
        label: 'promotions',
        href: '/pricing/promotions',
      },
    ],
  },
  {
    id: 'analytics',
    label: 'analytics',
    groups: [
      {
        id: 'analytics',
        items: [
          {
            id: 'analytics-models',
            label: 'models',
            description: 'modelAnalyticsDescription',
            icon: 'models',
            href: '/analytics/models',
          },
          {
            id: 'analytics-apps',
            label: 'apps',
            description: 'appAnalyticsDescription',
            icon: 'integration',
            href: '/analytics/apps',
          },
        ],
      },
    ],
  },
  {
    id: 'resources',
    label: 'resources',
    groups: [
      {
        id: 'developers',
        title: 'developers',
        items: [
          {
            id: 'quickstart',
            label: 'quickstart',
            description: 'quickstartDescription',
            icon: 'quickstart',
            href: '/docs/guide/quickstart.html',
          },
          {
            id: 'api-docs',
            label: 'apiDocs',
            description: 'apiDocsDescription',
            icon: 'docs',
            href: '/docs/api/overview.html',
          },
          {
            id: 'api-endpoints',
            label: 'endpoints',
            description: 'endpointsDescription',
            icon: 'endpoints',
            action: 'endpoints',
          },
          {
            id: 'integrations',
            label: 'integrations',
            description: 'integrationsDescription',
            icon: 'integration',
            href: '/docs/best-practices/claude-code.html',
          },
          {
            id: 'agent-skills',
            label: 'skills',
            description: 'skillsDescription',
            icon: 'skills',
            href: '/docs/guide/zenmux-skills.html',
          },
          {
            id: 'icons',
            label: 'icons',
            description: 'iconsDescription',
            icon: 'icons',
            href: '/icons',
            access: 'iconLibrary',
          },
        ],
      },
      {
        id: 'updates-support',
        title: 'updatesSupport',
        items: [
          {
            id: 'blog',
            label: 'blog',
            description: 'blogDescription',
            icon: 'blog',
            href: '/blog',
          },
          {
            id: 'changelog',
            label: 'changelog',
            description: 'changelogDescription',
            icon: 'content',
            href: '/changelog',
          },
          {
            id: 'campaign',
            label: 'campaign',
            description: 'campaignDescription',
            icon: 'campaign',
            href: '/campaign',
          },
          {
            id: 'roadmap',
            label: 'roadmap',
            description: 'roadmapDescription',
            icon: 'roadmap',
            href: 'https://github.com/orgs/ZenMux/projects/2',
          },
          {
            id: 'support',
            label: 'support',
            description: 'supportDescription',
            icon: 'help',
            href: '/supports',
          },
          {
            id: 'about',
            label: 'about',
            description: 'aboutDescription',
            icon: 'zenmux',
            href: '/aboutus',
          },
        ],
      },
    ],
  },
  { id: 'enterprise', label: 'enterprise', href: '/enterprise' },
];
export function visibleNavigation(access: NavigationAccess): NavigationRoute[] {
  const allowed = (entry: EntryBase) => !entry.access || access[entry.access];
  return ROUTES.filter(allowed)
    .map((route) => {
      if (!route.groups) return route;
      return {
        ...route,
        groups: route.groups
          .map((group) => ({ ...group, items: group.items.filter(allowed) }))
          .filter((group) => group.items.length > 0),
        footer: route.footer?.filter(allowed),
      };
    })
    .filter((route) => !route.groups || route.groups.length > 0);
}
export function navigationHref(href: string, locale: string): string {
  if (!href.startsWith('/docs/')) return href;
  const prefix = locale.toLowerCase().startsWith('zh') ? '/docs/zh/' : '/docs/';
  return prefix + href.slice('/docs/'.length);
}
export function navigationActive(pathname: string, href?: string): boolean {
  if (!href || !href.startsWith('/')) return false;
  const path = href.split(/[?#]/)[0];
  return pathname === path || pathname.startsWith(path + '/');
}
