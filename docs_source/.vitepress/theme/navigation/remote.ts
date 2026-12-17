import {
  navigationAccessKeys,
  navigationIconNames,
  type NavigationRoute,
} from './config';
import { isNavigationCopy } from './text';

type Item = Record<string, unknown>;
const icons = new Set<string>(navigationIconNames);

function validHref(href: unknown): boolean {
  if (typeof href !== 'string' || /[\\\s\p{Cc}]/u.test(href)) return false;
  if (href.startsWith('/')) return !href.startsWith('//');
  if (!href.startsWith('https://')) return false;
  try {
    const url = new URL(href);
    return !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}

// IDs are used as React/Vue keys and in dropdown selectors.
function validList(
  value: unknown,
  validate: (item: Item) => boolean,
  ids = new Set<string>(),
): boolean {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item: unknown) => {
      if (!item || typeof item !== 'object' || !('id' in item)) return false;
      const { id } = item;
      if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(id) || ids.has(id))
        return false;
      ids.add(id);
      return validate(item);
    })
  );
}

// Unknown fields (especially misspelled access rules) must not silently become public.
function onlyFields(item: Item, fields: string[]): boolean {
  return Object.keys(item).every((key) => fields.includes(key));
}

function validAccess(item: Item): boolean {
  return item.access === undefined ||
    (typeof item.access === 'string' && navigationAccessKeys.has(item.access));
}

function validEntry(item: Item): boolean {
  return (
    onlyFields(item, [
      'id',
      'label',
      'access',
      'icon',
      'description',
      'badge',
      'action',
      'href',
    ]) &&
    isNavigationCopy(item.label) && validAccess(item) &&
    (item.description === undefined || isNavigationCopy(item.description)) &&
    (item.icon === undefined ||
      (typeof item.icon === 'string' && icons.has(item.icon))) &&
    (item.badge === undefined || item.badge === 'Beta') &&
    (item.action === undefined
      ? validHref(item.href)
      : item.action === 'endpoints' && item.href === undefined)
  );
}

function validRoute(route: Item): boolean {
  if (
    !isNavigationCopy(route.label) || !validAccess(route) ||
    !onlyFields(route, ['id', 'label', 'access', 'href', 'groups', 'footer'])
  )
    return false;
  if (route.groups === undefined)
    return validHref(route.href) && route.footer === undefined;
  // Mobile flattens all columns into one list.
  const entryIds = new Set<string>();
  return (
    route.href === undefined &&
    validList(
      route.groups,
      (group) =>
        onlyFields(group, ['id', 'title', 'access', 'items']) &&
        validAccess(group) &&
        (group.title === undefined || isNavigationCopy(group.title)) &&
        validList(group.items, validEntry, entryIds),
    ) &&
    (route.footer === undefined ||
      (Array.isArray(route.footer) && route.footer.length === 0) ||
      validList(route.footer, validEntry, entryIds))
  );
}

// Reject the entire override on malformed data, including unknown permission names.
export function readNavigation(value: unknown): NavigationRoute[] | undefined {
  return validList(value, validRoute)
    ? (value as NavigationRoute[])
    : undefined;
}
