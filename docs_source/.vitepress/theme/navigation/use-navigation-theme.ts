import { onMounted, onUnmounted, ref } from 'vue';
export type NavigationTheme = 'Light' | 'Dark' | 'System';
const theme = ref<NavigationTheme>('System');
const storageKey = 'vitepress-theme-appearance';

function readTheme(value: string | null) {
  if (value === 'dark') return 'Dark';
  if (value === 'light') return 'Light';
  return 'System';
}

export function useNavigationTheme() {
  function onStorage(event: StorageEvent) {
    if (event.key === storageKey) theme.value = readTheme(event.newValue);
  }
  onMounted(() => {
    theme.value = readTheme(localStorage.getItem(storageKey));
    window.addEventListener('storage', onStorage);
  });
  onUnmounted(() => window.removeEventListener('storage', onStorage));
  function setTheme(value: NavigationTheme) {
    const mode = { Light: 'light', Dark: 'dark', System: 'auto' }[value];
    const oldValue = localStorage.getItem(storageKey);
    localStorage.setItem(storageKey, mode);
    theme.value = value;
    // VitePress exposes only the resolved boolean. Its storage listener also
    // needs the explicit mode, so Light/Dark stay fixed and System stays auto.
    window.dispatchEvent(new StorageEvent('storage', { key: storageKey, oldValue, newValue: mode, storageArea: localStorage }));
  }
  return { theme, setTheme };
}
