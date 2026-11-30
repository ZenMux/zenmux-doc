<script setup lang="ts">
import { computed } from 'vue';
import type { NavigationRoute } from './config';
import { navigationText } from './text';
import NavigationEntry from './NavigationEntry.vue';
const props = defineProps<{ route: NavigationRoute; locale: string; pathname: string; mobile?: boolean; sharedSurface?: boolean }>();
const panelStyle = computed(() => {
  if (props.mobile) return undefined;
  const desktopWidth = props.route.groups && props.route.groups.length > 1 ? 800 : 400;
  const width = props.sharedSurface ? '100%' : `min(${desktopWidth}px, calc(100vw - 32px))`;
  return { width };
});
const emit = defineEmits<{ navigate: [] }>();
</script>
<template>
  <div v-if="route.groups" :id="mobile ? undefined : `navigation-panel-${route.id}`" class="docs-navigation-panel" :class="{ 'docs-navigation-panel--mobile': mobile, 'docs-navigation-panel--shared': sharedSurface }" :style="panelStyle">
    <div class="docs-navigation-columns">
      <div v-for="group in route.groups" :key="group.id" class="docs-navigation-column">
        <div v-if="group.title" class="docs-navigation-group-title">{{ navigationText(locale, group.title) }}</div>
        <div class="docs-navigation-items">
          <NavigationEntry v-for="entry in group.items" :key="entry.id" :entry="entry" :locale="locale" :pathname="pathname" :mobile="mobile" :single-column="route.groups.length === 1" @navigate="emit('navigate')" />
        </div>
      </div>
    </div>
    <div v-if="mobile && route.footer?.length" class="docs-navigation-footer">
      <NavigationEntry v-for="entry in route.footer" :key="entry.id" :entry="entry" :locale="locale" :pathname="pathname" compact @navigate="emit('navigate')">{{ navigationText(locale, entry.label) }}</NavigationEntry>
    </div>
  </div>
</template>
