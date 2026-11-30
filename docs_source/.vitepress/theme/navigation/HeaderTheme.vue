<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useData } from 'vitepress';
import NavigationIcon from './NavigationIcon.vue';
import { useNavigationTheme, type NavigationTheme } from './use-navigation-theme';
const { localeIndex } = useData();
const { theme, setTheme } = useNavigationTheme();
const open = ref(false);
const root = ref<HTMLElement>();
const trigger = ref<HTMLButtonElement>();
const icon = computed(() => ({Light:'light',Dark:'dark',System:'system'} as const)[theme.value]);
const labels = computed(() => localeIndex.value === 'zh' ? { Light:'浅色', Dark:'深色', System:'跟随系统' } : { Light:'Light', Dark:'Dark', System:'System' });
function select(value: NavigationTheme) { setTheme(value); open.value = false; trigger.value?.focus(); }
function onOutside(event: PointerEvent) { if (event.target instanceof Node && !root.value?.contains(event.target)) open.value = false; }
function onKey(event: KeyboardEvent) { if (event.key === 'Escape' && open.value) { open.value = false; trigger.value?.focus(); } }
onMounted(() => { document.addEventListener('pointerdown', onOutside); document.addEventListener('keydown', onKey); });
onUnmounted(() => { document.removeEventListener('pointerdown', onOutside); document.removeEventListener('keydown', onKey); });
</script>
<template>
  <div ref="root" class="docs-header-theme">
    <button ref="trigger" type="button" class="docs-header-theme-trigger" :aria-label="labels.System" :aria-expanded="open" aria-controls="docs-header-theme-options" @click="open = !open"><NavigationIcon :name="icon" width="16" height="16" /></button>
    <div v-if="open" id="docs-header-theme-options" class="docs-header-theme-options">
      <button v-for="value in ['Light','Dark','System'] as const" :key="value" type="button" :aria-pressed="theme === value" @click="select(value)"><NavigationIcon :name="({Light:'light',Dark:'dark',System:'system'} as const)[value]" width="16" height="16" />{{ labels[value] }}</button>
    </div>
  </div>
</template>
