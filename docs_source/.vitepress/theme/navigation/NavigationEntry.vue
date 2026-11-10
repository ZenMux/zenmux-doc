<script setup lang="ts">
import { computed } from 'vue';
import { navigationHref, navigationActive, type NavigationEntry } from './config';
import { navigationText } from './text';
import NavigationIcon from './NavigationIcon.vue';
const props = defineProps<{ entry: NavigationEntry; locale: string; pathname: string; mobile?: boolean; singleColumn?: boolean; compact?: boolean }>();
const emit = defineEmits<{ navigate: [] }>();
const href = computed(() => {
  if (!props.entry.href) return undefined;
  const localized = navigationHref(props.entry.href, props.locale);
  return localized.startsWith('/docs/') || !localized.startsWith('/') ? localized : 'https://zenmux.ai' + localized;
});
const target = computed(() => {
  if (!href.value?.startsWith('https://')) return undefined;
  return href.value.startsWith('https://zenmux.ai/') ? '_self' : '_blank';
});
function navigate() {
  if (props.entry.action === 'endpoints') document.dispatchEvent(new CustomEvent('endpoints'));
  emit('navigate');
}
</script>
<template>
  <component
    :is="entry.action ? 'button' : 'a'"
    :type="entry.action ? 'button' : undefined"
    :href="href"
    :target="target"
    :rel="target === '_blank' ? 'noopener noreferrer' : undefined"
    :data-navigation-entry="entry.id"
    :aria-current="navigationActive(pathname, entry.href ? navigationHref(entry.href, locale) : undefined) ? 'page' : undefined"
    class="docs-navigation-entry"
    :class="{ 'docs-navigation-entry--compact': compact }"
    @click="navigate"
  >
    <slot>
      <span class="docs-navigation-entry-title">
        <NavigationIcon v-if="entry.icon" :name="entry.icon" class="docs-navigation-icon" />
        <span>{{ navigationText(locale, entry.label) }}</span>
        <span v-if="entry.badge" class="docs-navigation-badge">{{ entry.badge }}</span>
      </span>
      <span v-if="entry.description" class="docs-navigation-description" :class="{ 'docs-navigation-description--nowrap': !mobile && !singleColumn && locale === 'en-US' && entry.id !== 'pricing-subscription' }">
        {{ navigationText(locale, entry.description) }}
      </span>
    </slot>
  </component>
</template>
