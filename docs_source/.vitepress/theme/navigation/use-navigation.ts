import axios from 'axios';
import { computed, onMounted, ref } from 'vue';
import { useData, useRoute } from 'vitepress';
import { useAuth } from '../composables/use-auth';
import { navigationText } from './text';
import { visibleNavigation } from './config';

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
let staticDataRequested = false;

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
  const { user } = useAuth();
  const { localeIndex } = useData();
  const route = useRoute();
  onMounted(() => {
    if (staticDataRequested) return;
    staticDataRequested = true;
    axios.get<{ success: boolean; data?: unknown }>('https://zenmux.ai/api/frontend/public/static-data', { withCredentials: true })
      .then(response => {
        if (response.data.success) staticData.value = readNavigationStaticData(response.data.data);
      })
      .catch(() => { /* Keep the same local preview / production fallback as Home. */ });
  });
  const locale = computed(() => localeIndex.value === 'zh' ? 'zh-CN' : 'en-US');
  const access = computed(() => {
    const currentUser = user.value;
    const internalMember = currentUser?.flags?.internalMember === true;
    const isOrganization = currentUser?.activeAccount?.type?.toLowerCase() === 'organization';
    const numberId = parseInt(currentUser?.accountId ? currentUser.accountId.replace(/\D/g, '').slice(-2) : '00', 10);
    return {
      internalMember,
      agents: !!currentUser && !isOrganization && internalMember,
      imageStudio: !!currentUser && (!!currentUser.flags?.viewImageStudio || !!currentUser.flags?.view_image_studio || internalMember || numberId < staticData.value.imageStudioGray),
      video: staticData.value.showVideo || internalMember,
      subscription: !isOrganization && (!currentUser || staticData.value.allowAllUserSubscription || currentUser.flags?.subscription === true),
      iconLibrary: staticData.value.showIcons || internalMember,
    };
  });
  const routes = computed(() => visibleNavigation(access.value));
  return { user, routes, access, staticData, locale, route, t: (key: Parameters<typeof navigationText>[1]) => navigationText(locale.value, key) };
}
