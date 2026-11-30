<script lang="ts">
import { computed, defineComponent, type Component, type PropType } from 'vue';
import type { NavigationIconName } from './config';
import { navigationIcons, accountIcons, chromeIcons, type ChromeIconName, type AccountIconName } from './icons';
type IconName = NavigationIconName | AccountIconName | ChromeIconName;
const icons: Record<IconName, Component> = { ...navigationIcons, ...accountIcons, ...chromeIcons };
export default defineComponent({
  inheritAttrs: false,
  props: { name: { type: String as PropType<IconName>, required: true } },
  setup(props) {
    return { icon: computed(() => icons[props.name]) };
  },
});
</script>

<template>
  <component :is="icon" v-bind="$attrs" />
</template>
