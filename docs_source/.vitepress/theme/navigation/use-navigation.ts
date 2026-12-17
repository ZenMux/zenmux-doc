import { computed, onMounted, ref, shallowRef, watch } from 'vue';
import { useData, useRoute } from 'vitepress';
import { portalApi, useAuth } from '../composables/use-auth';
import { navigationText } from './text';
import { visibleNavigation, type NavigationRoute } from './config';
import { readNavigation } from './remote';
import { cacheNavigation, navigationCacheKey, readCachedNavigation, readSessionNavigation, sameNavigation } from './cache';
import settings from './navigation.json';

function loadLocalNavigation(): NavigationRoute[] {
  const routes = readNavigation(settings.navigation);
  if (!routes) throw new Error('Invalid Docs navigation.json');
  return routes;
}
const localNavigation = loadLocalNavigation();

export interface NavigationStaticData {
  imageStudioGray: number;
  showVideo: boolean;
  showIcons: boolean;
  allowAllUserSubscription: boolean;
  showGiftCenter: boolean;
  showNotification: boolean;
}

const previewDefaults: NavigationStaticData = {
  imageStudioGray: import.meta.env.DEV ? 100 : 0,
  showVideo: import.meta.env.DEV,
  showIcons: false,
  allowAllUserSubscription: false,
  showGiftCenter: false,
  showNotification: typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname),
};
const staticData = ref<NavigationStaticData>({ ...previewDefaults });
const remoteNavigation = shallowRef<NavigationRoute[]>();
let navigationRequest: AbortController | undefined;

export function readNavigationStaticData(value: unknown): NavigationStaticData {
  const result = { ...previewDefaults };
  if (typeof value !== 'object' || value === null) return result;
  if ('imageStudioGray' in value && typeof value.imageStudioGray === 'number' && Number.isFinite(value.imageStudioGray)) result.imageStudioGray = value.imageStudioGray;
  if ('showVideo' in value && typeof value.showVideo === 'boolean') result.showVideo = value.showVideo;
  if ('showIcons' in value && typeof value.showIcons === 'boolean') result.showIcons = value.showIcons;
  if ('allowAllUserSubscription' in value && typeof value.allowAllUserSubscription === 'boolean') result.allowAllUserSubscription = value.allowAllUserSubscription;
  if ('showGiftCenter' in value && typeof value.showGiftCenter === 'boolean') result.showGiftCenter = value.showGiftCenter;
  if ('showNotification' in value && typeof value.showNotification === 'boolean') result.showNotification = value.showNotification;
  return result;
}

export function useNavigation() {
  const { user, identityReady } = useAuth();
  const { localeIndex } = useData();
  const route = useRoute();
  // Sign-out clears user synchronously, before the logout API finishes.
  watch(user, (current, previous) => {
    if (previous && previous !== current) {
      navigationRequest?.abort();
      remoteNavigation.value = undefined;
    }
  }, { flush: 'sync' });
  onMounted(async () => {
    if (navigationRequest) return;
    navigationRequest = new AbortController();
    const { signal } = navigationRequest;
    const pending = portalApi.get<{ success: boolean; data?: { accountId: string | null; navigation?: unknown } | null }>(
      '/api/frontend/public/navigation', { signal },
    ).then(({ data }) => data.success === true ? data.data : undefined)
      .catch(() => undefined);
    portalApi
      .get<{ success: boolean; data?: unknown }>('/api/frontend/public/static-data')
      .then(response => {
        if (response.data.success === true) staticData.value = readNavigationStaticData(response.data.data);
      })
      .catch(() => { /* Keep the same local preview / production fallback as Home. */ });

    // Never display cached or live menus before /user/info confirms the session.
    if (!(await identityReady) || signal.aborted) return;
    const current = user.value;
    const accountId = current ? current.activeAccountId || current.accountId : null;
    const key = navigationCacheKey(current);
    const display = (menu: NavigationRoute[]) => {
      // Keep the current references (and any open popover) if the menu is identical.
      remoteNavigation.value = sameNavigation(routes.value, menu) ? routes.value : menu;
    };
    const cached = readCachedNavigation(key);
    if (cached) display(cached);

    window.addEventListener('storage', event => {
      if (event.key !== key || event.storageArea !== localStorage) return;
      const updated = readCachedNavigation(key);
      if (updated) display(updated);
      else if (event.newValue === null) remoteNavigation.value = undefined;
    }, { signal });

    const result = await pending;
    if (signal.aborted || user.value !== current) return;
    // Only a successful, explicit null resets the setting. A failed refresh keeps the last good menu.
    if (result === null) {
      remoteNavigation.value = undefined;
      cacheNavigation(key, null);
      return;
    }
    if (!result || result.accountId !== accountId) return;
    const fresh = readSessionNavigation(result.navigation);
    if (!fresh) return;
    if (remoteNavigation.value && sameNavigation(remoteNavigation.value, fresh)) return;
    display(fresh);
    cacheNavigation(key, fresh);
  });
  const locale = computed(() => localeIndex.value === 'zh' ? 'zh-CN' : 'en-US');
  const access = computed(() => {
    const currentUser = user.value;
    const internalMember = currentUser?.flags?.internalMember === true;
    const isOrganization = currentUser?.activeAccount?.type?.toLowerCase() === 'organization';
    const numberId = parseInt(currentUser?.accountId ? currentUser.accountId.replace(/\D/g, '').slice(-2) : '00', 10);
    return {
      ...currentUser?.flags,
      internalMember,
      agents: !!currentUser && !isOrganization && internalMember,
      imageStudio: !!currentUser && (!!currentUser.flags?.viewImageStudio || !!currentUser.flags?.view_image_studio || internalMember || numberId < staticData.value.imageStudioGray),
      video: staticData.value.showVideo || internalMember,
      subscription: !isOrganization && (!currentUser || staticData.value.allowAllUserSubscription || currentUser.flags?.subscription === true),
      iconLibrary: staticData.value.showIcons || internalMember,
    };
  });
  const routes = computed(() => remoteNavigation.value ?? visibleNavigation(access.value, localNavigation));
  return { user, routes, access, staticData, locale, route, t: (key: Parameters<typeof navigationText>[1]) => navigationText(locale.value, key) };
}
