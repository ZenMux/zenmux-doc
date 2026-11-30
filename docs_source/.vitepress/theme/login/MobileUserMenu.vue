<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { ElDrawer } from 'element-plus';
import 'element-plus/theme-chalk/el-drawer.css';
import 'element-plus/theme-chalk/el-overlay.css';
import { useAuth, type AccountContext } from '../composables/use-auth';
import { useNavigation } from '../navigation/use-navigation';
import { getMobileAccountMenu } from '../navigation/mobileAccountMenu';
import NavigationIcon from '../navigation/NavigationIcon.vue';
import IconChevronUpDown from '../icons/IconChevron_up_down.vue';
import IconSetting from '../icons/IconSetting_01.vue';
import Checked from '../icons/Checked.vue';

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();
const { user, logout, switchAccount } = useAuth();
const { access, staticData, locale } = useNavigation();
const switching = ref(false);
const switcherOpen = ref(false);
const switchError = ref('');
const avatarFailed = ref(false);
const isZh = computed(() => locale.value.startsWith('zh'));
const activeAccount = computed<AccountContext>(
  () =>
    user.value?.activeAccount || {
      accountId: user.value?.activeAccountId || user.value?.accountId || '',
      type: 'person',
      displayName: user.value?.displayName || '',
      avatarUrl: user.value?.avatarUrl || '',
    }
);
const accounts = computed(() =>
  user.value?.accounts?.length ? user.value.accounts : [activeAccount.value]
);
const personal = computed(
  () => activeAccount.value.type.toLowerCase() !== 'organization'
);
const organizationAdmin = computed(
  () => !personal.value && activeAccount.value.role?.toLowerCase() === 'admin'
);
const groups = computed(() =>
  getMobileAccountMenu({
    enabled: user.value?.inWhiteList === true,
    imageStudio: access.value.imageStudio,
    video: access.value.video,
    agents: access.value.agents,
    personal: personal.value,
    billing: personal.value || organizationAdmin.value,
    organizationAdmin: organizationAdmin.value,
    enterpriseHub:
      organizationAdmin.value &&
      activeAccount.value.accountId ===
        (user.value?.activeAccountId || user.value?.accountId) &&
      user.value?.flags?.enterpriseVerified === true,
    inviteEarn: personal.value && !user.value?.flags?.kolMember,
    friends: personal.value && user.value?.flags?.friends === true,
    campusAmbassador:
      personal.value && user.value?.flags?.campusAmbassador === true,
    giftCenter:
      personal.value &&
      (staticData.value.showGiftCenter ||
        user.value?.flags?.internalMember === true),
  })
);
function avatarUrl(account: AccountContext) {
  const value = account.avatarUrl;
  if (!value) return '';
  if (/^https?:\/\//.test(value)) return value;
  return `https://zenmux.ai/api/frontend/public/image/${value.replace(
    /^\/+/,
    ''
  )}`;
}
function accountType(account: AccountContext) {
  return account.type.toLowerCase() === 'organization'
    ? 'Organization'
    : 'Personal';
}
function close() {
  switcherOpen.value = false;
  switchError.value = '';
  emit('close');
}
function follow(path: string) {
  close();
  window.location.assign(`https://zenmux.ai${path}`);
}
function signOut() {
  close();
  logout();
}
async function selectAccount(account: AccountContext) {
  if (switching.value || account.accountId === activeAccount.value.accountId)
    return;
  switching.value = true;
  switchError.value = '';
  try {
    await switchAccount(account.accountId);
  } catch {
    switchError.value = isZh.value
      ? '切换账户失败，请重试'
      : 'Unable to switch account. Please retry.';
    switching.value = false;
  }
}
watch(
  () => props.open,
  (open) => {
    if (!open) {
      switcherOpen.value = false;
      switchError.value = '';
    }
  }
);
watch(
  () => activeAccount.value.avatarUrl,
  () => {
    avatarFailed.value = false;
  }
);
let desktop: MediaQueryList | undefined;
function onDesktop() {
  if (desktop?.matches) close();
}
onMounted(() => {
  desktop = window.matchMedia('(min-width: 1100px)');
  desktop.addEventListener('change', onDesktop);
});
onUnmounted(() => desktop?.removeEventListener('change', onDesktop));
</script>

<template>
  <ElDrawer
    :model-value="open"
    :title="isZh ? '账户' : 'Account'"
    :with-header="false"
    :show-close="false"
    size="min(300px, 100vw)"
    direction="rtl"
    append-to-body
    modal-class="docs-mobile-user-overlay"
    class="docs-mobile-user-drawer"
    @close="close"
  >
    <div class="mobile-user-menu">
      <div class="active-account-row">
        <span class="account-avatar"
          ><slot name="avatar">
            <img
              v-if="avatarUrl(activeAccount) && !avatarFailed"
              :src="avatarUrl(activeAccount)"
              alt=""
              @error="avatarFailed = true"
            />
            <span v-else>{{
              activeAccount.displayName.charAt(0).toUpperCase()
            }}</span>
          </slot></span
        >
        <span class="account-text">
          <span class="account-name">{{
            activeAccount.displayName || user?.displayName
          }}</span>
          <button
            class="account-type"
            :aria-expanded="switcherOpen"
            aria-controls="docs-account-switcher"
            @click="switcherOpen = !switcherOpen"
          >
            <span>{{ accountType(activeAccount) }}</span
            ><IconChevronUpDown />
          </button>
        </span>
        <button
          class="account-info"
          :aria-label="isZh ? '账户设置' : 'Account settings'"
          @click="follow('/platform/settings')"
        >
          <IconSetting />
        </button>
      </div>
      <div
        v-if="switcherOpen"
        id="docs-account-switcher"
        class="account-switcher"
      >
        <button
          v-for="account in accounts"
          :key="account.accountId"
          class="switch-account-row"
          :disabled="switching"
          :aria-pressed="account.accountId === activeAccount.accountId"
          @click="selectAccount(account)"
        >
          <span class="switch-avatar"
            ><img v-if="avatarUrl(account)" :src="avatarUrl(account)" alt="" />
            <span v-else>{{
              account.displayName.charAt(0).toUpperCase()
            }}</span></span
          >
          <span class="account-text"
            ><span class="account-name">{{
              account.displayName || user?.email
            }}</span
            ><span class="account-type-label">{{
              accountType(account)
            }}</span></span
          >
          <Checked
            v-if="account.accountId === activeAccount.accountId"
            class="account-check"
          />
        </button>
        <p v-if="switchError" role="alert" class="switch-error">
          {{ switchError }}
        </p>
      </div>
      <div class="user-menu-body">
        <template v-for="(group, index) in groups" :key="index">
          <div class="menu-divider" />
          <div class="user-menu-group">
            <a
              v-for="item in group"
              :key="item.key"
              :href="`https://zenmux.ai${item.path}`"
              class="user-menu-item"
              @click="close"
            >
              <NavigationIcon
                :name="item.icon"
                class="user-menu-icon"
              /><span>{{ isZh ? item.zh : item.defaultMessage }}</span>
            </a>
          </div>
        </template>
        <div class="menu-divider" />
        <button class="user-menu-item" @click="signOut">
          <NavigationIcon name="shutdown" class="user-menu-icon" /><span>{{
            isZh ? '退出登录' : 'Sign Out'
          }}</span>
        </button>
      </div>
    </div>
  </ElDrawer>
</template>

<style scoped>
.mobile-user-menu {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: env(safe-area-inset-top, 0px) 12px
    calc(34px + env(safe-area-inset-bottom, 0px));
  color: var(--docs-navigation-foreground);
  font-size: 15px;
  line-height: 18px;
}
.active-account-row {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 56px;
  padding: 8px 10px;
}
.account-avatar {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
}
.account-avatar > img,
.account-avatar > span,
.switch-avatar > img,
.switch-avatar > span {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--zm-bg-secondary);
}
.account-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  align-items: flex-start;
  min-width: 0;
}
.account-name {
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 590;
  line-height: 17px;
}
.account-type {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 14px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--zm-text-secondary);
  font-size: 12px;
  line-height: 14px;
}
.account-type svg {
  width: 12px;
  height: 12px;
  color: #999;
}
.account-info {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 40px;
  width: 40px;
  height: 40px;
  margin: -13px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #999;
}
.account-info svg {
  width: 16px;
  height: 16px;
}
.user-menu-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.user-menu-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.menu-divider {
  border-top: 0.5px solid var(--zm-border-primary);
}
.user-menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 40px;
  padding: 4px 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--docs-navigation-foreground);
  font-size: 15px;
  font-weight: 400;
  line-height: 18px;
  text-decoration: none;
}
.user-menu-item:hover,
.user-menu-item:focus-visible {
  background: var(--zm-bg-secondary);
}
.user-menu-icon {
  flex: 0 0 16px;
  width: 16px;
  height: 16px;
  color: #999;
}
.account-switcher {
  position: absolute;
  top: calc(60px + env(safe-area-inset-top, 0px));
  left: 12px;
  right: 12px;
  z-index: 2;
  padding: 4px;
  border-radius: 12px;
  background: var(--zm-bg-primary);
  box-shadow: 0 0 1px #0003, 0 14px 14px #0001;
}
.switch-account-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 56px;
  padding: 8px 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--docs-navigation-foreground);
  text-align: left;
}
.switch-account-row + .switch-account-row {
  border-top: 0.5px solid var(--zm-border-primary);
}
.switch-account-row:hover {
  background: var(--zm-bg-secondary);
}
.switch-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 40px;
  width: 40px;
  height: 40px;
}
.account-type-label {
  color: #999;
  font-size: 12px;
  line-height: 14px;
}
.account-check {
  flex: 0 0 16px;
  width: 16px;
  height: 16px;
}
.switch-error {
  padding: 4px 12px;
  color: var(--vp-c-danger-1);
  font-size: 12px;
}
:global(.docs-mobile-user-overlay) {
  z-index: 10000 !important;
  background: rgba(0, 0, 0, 0.6);
}
:global(.docs-mobile-user-drawer.el-drawer) {
  background: var(--zm-bg-primary);
  box-shadow: none;
}
:global(.docs-mobile-user-drawer .el-drawer__body) {
  padding: 0;
}
:global(.dark .docs-mobile-user-drawer .user-menu-icon) {
  color: var(--zm-text-secondary);
}
</style>
