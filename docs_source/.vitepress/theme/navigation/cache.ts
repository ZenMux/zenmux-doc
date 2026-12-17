import type { UserInfo } from '../composables/use-auth';
import { userFlagKeys } from '../composables/user-flags';
import type { NavigationRoute } from './config';
import { readNavigation } from './remote';

const prefix = 'zenmux:docs:navigation:v1:';

export function navigationCacheKey(user: UserInfo | null): string {
  if (!user) return prefix + 'guest';
  const flags = userFlagKeys.map(key => user.flags?.[key] === true ? '1' : '0').join('');
  return prefix + JSON.stringify([
    user.userId, user.activeAccountId || user.accountId, user.activeAccount?.type, flags,
  ]);
}

// An empty array is an explicit permission result, not a missing setting.
export function readSessionNavigation(value: unknown): NavigationRoute[] | undefined {
  return Array.isArray(value) && value.length === 0 ? [] : readNavigation(value);
}

export function readCachedNavigation(key: string): NavigationRoute[] | undefined {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return readSessionNavigation(JSON.parse(raw)?.navigation);
  } catch { /* Use the bundled menu if storage is unavailable or corrupt. */ }
}

// Field order is immaterial, but the order of routes, columns and links is significant.
function serialize(navigation: NavigationRoute[]): string {
  return JSON.stringify({ navigation }, (_, value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
  });
}

export function sameNavigation(a: NavigationRoute[], b: NavigationRoute[]): boolean {
  return a === b || serialize(a) === serialize(b);
}

export function cacheNavigation(key: string, navigation: NavigationRoute[] | null) {
  try {
    if (navigation === null) localStorage.removeItem(key);
    else localStorage.setItem(key, serialize(navigation));
  } catch { /* The current page can still use the fresh menu. */ }
}
