import { userFlagKeys, type UserFlags } from '../composables/user-flags';
import type { NavigationCopy } from './text';

// Derived rules keep account context and rollout checks, especially for subscription.
const derivedAccessKeys = ['imageStudio', 'video', 'agents', 'subscription', 'iconLibrary'] as const;
export const navigationAccessKeys = new Set<string>([...userFlagKeys, ...derivedAccessKeys]);
export type NavigationAccess = UserFlags & Record<(typeof derivedAccessKeys)[number], boolean>;

type Restricted = { access?: keyof NavigationAccess };
type EntryBase = Restricted & {
  id: string;
  label: NavigationCopy;
  description?: NavigationCopy;
  icon?: NavigationIconName;
  badge?: 'Beta';
};
export type NavigationEntry = EntryBase &
  ({ href: string; action?: never } | { action: 'endpoints'; href?: never });
export type NavigationGroup = Restricted & {
  id: string;
  title?: NavigationCopy;
  items: NavigationEntry[];
};
export type NavigationRoute = EntryBase &
  (
    | { href: string; groups?: never; footer?: never }
    | { href?: never; groups: NavigationGroup[]; footer?: NavigationEntry[] }
  );
export const navigationIconNames = [
  'models',
  'agent',
  'library',
  'insurance',
  'subscription',
  'builderPricing',
  'wallet',
  'chat',
  'image',
  'video',
  'quickstart',
  'docs',
  'endpoints',
  'integration',
  'skills',
  'blog',
  'content',
  'campaign',
  'roadmap',
  'help',
  'icons',
  'zenmux',
] as const;
export type NavigationIconName = (typeof navigationIconNames)[number];
export function visibleNavigation(
  access: NavigationAccess,
  routes: NavigationRoute[],
): NavigationRoute[] {
  const allowed = (entry: Restricted) =>
    entry.access === undefined || access[entry.access] === true;
  return routes
    .filter(allowed)
    .map((route) => {
      if (!route.groups) return route;
      return {
        ...route,
        groups: route.groups
          .filter(allowed)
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
