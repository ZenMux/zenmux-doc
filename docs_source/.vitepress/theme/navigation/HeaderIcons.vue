<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, shallowRef, watch } from 'vue';
import { useData } from 'vitepress';
import IconHeaderSearch from '../icons/IconHeaderSearch.vue';
import Web from '../icons/Web.vue';
import IconGithub from '../icons/IconGithub.vue';
const { page } = useData();
const searchTarget = shallowRef<HTMLElement | null>(null);
const languageTarget = shallowRef<HTMLElement | null>(null);
function updateTargets() {
  searchTarget.value = document.querySelector<HTMLElement>('.VPNavBarSearch .DocSearch-Search-Icon');
  languageTarget.value = document.querySelector<HTMLElement>('.VPNavBarTranslations .vpi-languages');
  searchTarget.value?.classList.add('docs-header-icon-host');
  languageTarget.value?.classList.add('docs-header-icon-host');
}
onMounted(updateTargets);
watch(() => page.value.relativePath, () => nextTick(updateTargets));
onUnmounted(() => {
  searchTarget.value?.classList.remove('docs-header-icon-host');
  languageTarget.value?.classList.remove('docs-header-icon-host');
});
</script>

<template>
  <a class="docs-header-github" href="https://github.com/ZenMux/zenmux-doc" target="_blank" rel="noopener noreferrer" aria-label="GitHub" title="GitHub"><IconGithub width="18" height="18" /></a>
  <Teleport v-if="searchTarget" :to="searchTarget"><IconHeaderSearch width="16" height="16" /></Teleport>
  <Teleport v-if="languageTarget" :to="languageTarget"><Web width="16" height="16" /></Teleport>
</template>
