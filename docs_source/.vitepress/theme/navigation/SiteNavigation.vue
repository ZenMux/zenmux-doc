<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { autoUpdate } from '@floating-ui/dom';
import { useBodyScrollLock } from '../composables/use-body-scroll-lock';
import { useNavigation } from './use-navigation';
import NavigationPanel from './NavigationPanel.vue';
import NavigationEntry from './NavigationEntry.vue';
import NavigationIcon from './NavigationIcon.vue';
import LogoText from '../icons/LogoText.vue';
import IconClose from '../icons/IconClose.vue';
import { navigationActive, navigationHref, type NavigationRoute } from './config';
const { routes, locale, route, t } = useNavigation();
const nav = ref<HTMLElement>();
const panel = ref<HTMLElement>();
const content = ref<HTMLElement>();
const keyboard = ref(false);
const positioned = ref(false);
const mobileTrigger = ref<HTMLButtonElement>();
const drawer = ref<HTMLElement>();
const openMenu = ref<string | null>(null);
const mobileOpen = ref(false);
const position = ref({ left: '16px', top: '48px', width: '400px', height: '0px' });
const currentRoute = computed(() => routes.value.find(item => item.id === openMenu.value));
let timer: ReturnType<typeof setTimeout> | undefined;
let cleanupPosition: (() => void) | undefined;
useBodyScrollLock(mobileOpen);
function isActive(item: NavigationRoute) {
  const matches = (href?: string) => !!href && navigationActive(route.path, navigationHref(href, locale.value));
  return item.groups ? item.groups.some(group => group.items.some(entry => matches(entry.href))) || item.footer?.some(entry => matches(entry.href)) : matches(item.href);
}
function cancelTimer() { if (timer) clearTimeout(timer); timer = undefined; }
function show(id: string, fromKeyboard = false) { cancelTimer(); keyboard.value = fromKeyboard; openMenu.value = id; }
function schedule(id: string | null, delay: number) { cancelTimer(); if (id && openMenu.value) { show(id); return; } timer = setTimeout(() => { keyboard.value = false; openMenu.value = id; }, delay); }
function close() { cancelTimer(); openMenu.value = null; mobileOpen.value = false; }
async function focusPanel(id: string) {
  show(id, true);
  await nextTick();
  panel.value?.querySelector<HTMLElement>('a,button')?.focus();
}
async function openMobile() {
  close(); mobileOpen.value = true;
  await nextTick(); drawer.value?.querySelector<HTMLElement>('.docs-navigation-drawer-header button')?.focus();
}
function closeMobile() { mobileOpen.value = false; mobileTrigger.value?.focus(); }
function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    if (mobileOpen.value) { closeMobile(); return; }
    const id = openMenu.value; close();
    if (id) nav.value?.querySelector<HTMLButtonElement>(`[data-navigation-trigger="${id}"]`)?.focus();
  }
  if (event.key !== 'Tab' || !mobileOpen.value || !drawer.value) return;
  const elements = Array.from(drawer.value.querySelectorAll<HTMLElement>('button,a,summary')).filter(element => element.getClientRects().length > 0);
  const first = elements[0], last = elements[elements.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
}
function onPanelBlur(event: FocusEvent) {
  if (!(event.relatedTarget instanceof Node) || !panel.value?.contains(event.relatedTarget)) schedule(null, 150);
}
function onOutside(event: PointerEvent) {
  if (event.target instanceof Node && !nav.value?.contains(event.target) && !panel.value?.contains(event.target)) { cancelTimer(); openMenu.value = null; }
}
const desktopQuery = ref<MediaQueryList>();
function onResize() { if (desktopQuery.value?.matches) closeMobile(); else openMenu.value = null; }
watch([() => route.path, locale], close);
watch(routes, () => { if (!currentRoute.value) openMenu.value = null; });
watch([currentRoute, locale, keyboard], async ([item]) => {
  cleanupPosition?.(); cleanupPosition = undefined;
  if (!item) { positioned.value = false; return; }
  await nextTick();
  // A later hover can supersede this update while Vue is rendering.
  if (currentRoute.value?.id !== item.id) return;
  const trigger = nav.value?.querySelector<HTMLElement>(`[data-navigation-trigger="${item.id}"]`);
  const floating = panel.value;
  const body = content.value;
  if (!trigger || !floating || !body) return;
  const update = () => {
    const anchor = trigger.getBoundingClientRect();
    if (!anchor.width || !anchor.height) { close(); return; }
    const width = Math.min(item.groups && item.groups.length > 1 ? 800 : 400, window.innerWidth - 32);
    const style = window.getComputedStyle(floating);
    const horizontalBorder = parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
    const verticalBorder = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    body.style.width = `${width - horizontalBorder}px`;
    const height = body.getBoundingClientRect().height + verticalBorder;
    const alignedLeft = item.id === 'studio' ? anchor.left : anchor.left + (anchor.width - width) / 2;
    const left = Math.max(16, Math.min(alignedLeft, window.innerWidth - width - 16));
    // Start 8px above the bottom of the 56px navigation bar.
    let top = anchor.top + 48;
    if (top + height > window.innerHeight - 16 && anchor.top - height - 4 >= 16) top = anchor.top - height - 4;
    position.value = { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` };
  };
  update();
  const positionFrame = requestAnimationFrame(() => {
    // Commit the opening position before enabling geometry transitions.
    floating.getBoundingClientRect();
    positioned.value = true;
  });
  const stopUpdate = autoUpdate(trigger, floating, update, { elementResize: false });
  const observer = new ResizeObserver(update);
  observer.observe(body);
  const animation = !keyboard.value && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: 80, fill: 'backwards', easing: 'ease-out' })
    : undefined;
  cleanupPosition = () => { cancelAnimationFrame(positionFrame); stopUpdate(); observer.disconnect(); animation?.cancel(); };
});
onMounted(() => {
  document.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', onOutside);
  desktopQuery.value = window.matchMedia('(min-width: 1100px)');
  desktopQuery.value.addEventListener('change', onResize);
});
onUnmounted(() => {
  cancelTimer(); cleanupPosition?.();
  document.removeEventListener('keydown', onKey);
  document.removeEventListener('pointerdown', onOutside);
  desktopQuery.value?.removeEventListener('change', onResize);
});
</script>
<template>
  <div class="docs-site-navigation">
    <nav ref="nav" class="docs-desktop-navigation" :aria-label="t('openNavigation')">
      <template v-for="item in routes" :key="item.id">
        <button v-if="item.groups" type="button" class="docs-navigation-trigger" :class="{ 'docs-navigation-trigger--active': openMenu === item.id || isActive(item) }" :id="`navigation-trigger-${item.id}`" :data-navigation-trigger="item.id" :aria-expanded="openMenu === item.id" :aria-controls="`navigation-panel-${item.id}`" @mouseenter="schedule(item.id,100)" @mouseleave="schedule(null,150)" @click="openMenu === item.id ? close() : show(item.id)" @keydown.down.prevent="focusPanel(item.id)" @keydown.enter.prevent="focusPanel(item.id)" @keydown.space.prevent="focusPanel(item.id)">
          <span class="docs-navigation-label">{{ t(item.label) }}</span><NavigationIcon name="chevron" width="14" height="14" class="docs-navigation-chevron" :class="{ 'docs-navigation-chevron--open': openMenu === item.id }" />
        </button>
        <NavigationEntry v-else :entry="{id:item.id,label:item.label,href:item.href}" :locale="locale" :pathname="route.path" class="docs-navigation-trigger" compact><span class="docs-navigation-label">{{ t(item.label) }}</span></NavigationEntry>
      </template>
    </nav>
    <button ref="mobileTrigger" class="docs-mobile-navigation-trigger" type="button" :aria-label="t('openNavigation')" :aria-expanded="mobileOpen" aria-controls="docs-navigation-drawer" @click="openMobile"><NavigationIcon name="menu" width="20" height="20" /></button>
    <Teleport to="body">
      <div v-if="currentRoute" ref="panel" class="docs-navigation-floating" data-navigation-surface :data-motion="keyboard ? 'instant' : 'animated'" :class="{ 'docs-navigation-floating--instant': keyboard || !positioned }" :aria-labelledby="`navigation-trigger-${currentRoute.id}`" :style="position" @mouseenter="cancelTimer" @mouseleave="schedule(null,150)" @focusout="onPanelBlur">
        <div ref="content" class="docs-navigation-surface-content" style="width: 100%"><NavigationPanel :route="currentRoute" :locale="locale" :pathname="route.path" shared-surface @navigate="close" /></div>
      </div>
      <div v-if="mobileOpen" class="docs-navigation-backdrop" @click.self="closeMobile">
        <section id="docs-navigation-drawer" ref="drawer" role="dialog" aria-modal="true" :aria-label="t('openNavigation')" class="docs-navigation-drawer">
          <div class="docs-navigation-drawer-header">
            <a href="https://zenmux.ai/" aria-label="ZenMux" @click="closeMobile"><LogoText aria-hidden="true" viewBox="0 10 89 20" width="89" height="20" /></a>
            <button type="button" :aria-label="t('closeNavigation')" @click="closeMobile"><IconClose aria-hidden="true" width="20" height="20" /></button>
          </div>
          <nav :aria-label="t('openNavigation')" class="docs-mobile-navigation-list">
            <div v-for="item in routes" :key="item.id" class="docs-mobile-navigation-group">
              <details v-if="item.groups">
                <summary class="docs-mobile-navigation-label">
                  <span>{{ t(item.label) }}</span>
                  <NavigationIcon name="chevron" width="14" height="14" stroke-width="2.25" class="docs-mobile-navigation-chevron" />
                </summary>
                <div class="docs-mobile-navigation-items">
                  <NavigationEntry v-for="entry in item.groups.flatMap(group => group.items)" :key="entry.id" :entry="entry" :locale="locale" :pathname="route.path" compact class="docs-mobile-navigation-link" @navigate="closeMobile">
                    <span>{{ t(entry.label) }}</span>
                    <span v-if="entry.badge" class="docs-mobile-navigation-badge">{{ entry.badge }}</span>
                  </NavigationEntry>
                </div>
              </details>
              <NavigationEntry v-else :entry="{id:item.id,label:item.label,href:item.href}" :locale="locale" :pathname="route.path" compact class="docs-mobile-navigation-label" @navigate="closeMobile">{{ t(item.label) }}</NavigationEntry>
              <div aria-hidden="true" class="docs-mobile-navigation-divider" />
            </div>
          </nav>
        </section>
      </div>
    </Teleport>
  </div>
</template>
