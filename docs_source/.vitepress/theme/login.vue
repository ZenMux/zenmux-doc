<template>
  <span class="login-button" :class="{ 'with-notification-space': user && staticData.showNotification }">
    <a v-if="user" href="https://zenmux.ai/platform" target="_self" class="docs-header-dashboard">{{ labels.dashboard }}</a>
    <el-button
      v-if="!user && !isLoading"
      type="primary"
      @click="handleClick"
      :disabled="isCopied"
    >
      {{ labels.login }}
    </el-button>
    <my-icon
      v-else-if="isLoading"
      className="loading-icon"
      name="sync-circle"
      :style="{ animation: 'spin 2s linear infinite' }"
    >
      <el-icon-loading />
    </my-icon>
    <button v-else-if="user" type="button" class="docs-mobile-user-trigger" :aria-label="labels.account"
      :aria-expanded="mobileDrawerOpen" @click="mobileDrawerOpen = true">
          <span class="user-avatar-wrap mobile-user-avatar-wrap">
            <img
              v-if="activeAvatarUrl"
              :src="getAvatarUrl(activeAvatarUrl)"
              :alt="activeDisplayName ? `${activeDisplayName} avatar` : 'avatar'"
              class="user-avatar"
            />
            <span v-else class="user-avatar text-avatar">
              {{ activeDisplayName ? activeDisplayName.charAt(0).toUpperCase() : "" }}
            </span>
            <span v-if="membershipPlanKey" class="avatar-membership-ring-clip" aria-hidden="true">
              <span
                class="avatar-membership-ring"
                :class="membershipPlanClass"
              />
            </span>
            <span
              v-if="membershipPlanKey"
              class="membership-plan-tag"
              :aria-label="`${membershipPlanLabel} member`"
            >
              <span class="membership-plan-icon-wrap">
                <span class="membership-plan-icon-background" />
                <IconSubscriptionColor class="membership-plan-icon" />
              </span>
              <span class="membership-plan-label" :class="membershipPlanClass">
                {{ membershipPlanLabel }}
              </span>
            </span>
          </span>
    </button>
    <el-dropdown
      v-if="user && !isLoading"
      class="docs-desktop-user-menu"
      trigger="hover"
      placement="bottom-end"
      popper-class="docs-user-dropdown-popper"
    >
      <template #default>
        <span class="user-avatar-trigger">
          <span class="user-avatar-wrap">
            <img
              v-if="activeAvatarUrl"
              :src="getAvatarUrl(activeAvatarUrl)"
              :alt="activeDisplayName ? `${activeDisplayName} avatar` : 'avatar'"
              class="user-avatar"
            />
            <span v-else class="user-avatar text-avatar">
              {{ activeDisplayName ? activeDisplayName.charAt(0).toUpperCase() : "" }}
            </span>
            <span v-if="membershipPlanKey" class="avatar-membership-ring-clip" aria-hidden="true">
              <span
                class="avatar-membership-ring"
                :class="membershipPlanClass"
              />
            </span>
            <span
              v-if="membershipPlanKey"
              class="membership-plan-tag"
              :aria-label="`${membershipPlanLabel} member`"
            >
              <span class="membership-plan-icon-wrap">
                <span class="membership-plan-icon-background" />
                <IconSubscriptionColor class="membership-plan-icon" />
              </span>
              <span class="membership-plan-label" :class="membershipPlanClass">
                {{ membershipPlanLabel }}
              </span>
            </span>
          </span>
        </span>
      </template>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item
            v-for="item in menuItems"
            :key="item.label"
            class="user-dropdown-item"
            :divided="item.icon === 'guide'"
            @click="() => handleAction(item.slug)"
          >
            <span class="user-menu-row">
              <NavigationIcon :name="item.icon" class="user-menu-icon" />
              <span class="user-menu-label">{{ item.label }}</span>
            </span>
          </el-dropdown-item>
          <el-dropdown-item
            class="user-dropdown-item user-dropdown-item--signout"
            divided
            @click="goLogout"
          >
            <span class="user-menu-row">
              <NavigationIcon name="shutdown" class="user-menu-icon" />
              <span class="user-menu-label">{{ labels.signOut }}</span>
            </span>
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
    <MobileUserMenu v-if="user" :open="mobileDrawerOpen" @close="mobileDrawerOpen = false">
      <template #avatar>
          <span class="user-avatar-wrap mobile-user-avatar-wrap">
            <img
              v-if="activeAvatarUrl"
              :src="getAvatarUrl(activeAvatarUrl)"
              :alt="activeDisplayName ? `${activeDisplayName} avatar` : 'avatar'"
              class="user-avatar"
            />
            <span v-else class="user-avatar text-avatar">
              {{ activeDisplayName ? activeDisplayName.charAt(0).toUpperCase() : "" }}
            </span>
            <span v-if="membershipPlanKey" class="avatar-membership-ring-clip" aria-hidden="true">
              <span
                class="avatar-membership-ring"
                :class="membershipPlanClass"
              />
            </span>
            <span
              v-if="membershipPlanKey"
              class="membership-plan-tag"
              :aria-label="`${membershipPlanLabel} member`"
            >
              <span class="membership-plan-icon-wrap">
                <span class="membership-plan-icon-background" />
                <IconSubscriptionColor class="membership-plan-icon" />
              </span>
              <span class="membership-plan-label" :class="membershipPlanClass">
                {{ membershipPlanLabel }}
              </span>
            </span>
          </span>
      </template>
    </MobileUserMenu>
  </span>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import "element-plus/theme-chalk/base.css";
import "element-plus/theme-chalk/dark/css-vars.css";
import "element-plus/theme-chalk/el-button.css";
import "element-plus/theme-chalk/el-dropdown.css";
import "element-plus/theme-chalk/el-dropdown-menu.css";
import "element-plus/theme-chalk/el-dropdown-item.css";
import {
  ElButton,
  ElDropdown,
  ElDropdownMenu,
  ElDropdownItem,
} from "element-plus";
import MyIcon from "./icon.vue";
import MobileUserMenu from "./login/MobileUserMenu.vue";
import NavigationIcon from "./navigation/NavigationIcon.vue";
import type { AccountIconName } from "./navigation/icons";
import IconSubscriptionColor from "./icons/IconSubscriptionColor.vue";
import { inBrowser, useData } from "vitepress";
import { useAuth } from "./composables/use-auth";
import { useNavigation } from "./navigation/use-navigation";

interface UserMenuItem {
  label: string;
  slug: string;
  icon: AccountIconName;
}

const PLAN_STYLE_CLASSES: Record<string, string> = {
  pro: "membership-plan--pro",
  starter: "membership-plan--starter",
  max: "membership-plan--max",
  ultra: "membership-plan--ultra",
};

function formatPlanLabel(planKey: string) {
  return planKey.charAt(0).toUpperCase() + planKey.slice(1);
}

export default defineComponent({
  name: "LoginButton",
  components: {
    ElButton,
    ElDropdown,
    ElDropdownMenu,
    ElDropdownItem,
    MyIcon,
    MobileUserMenu,
    NavigationIcon,
    IconSubscriptionColor,
  },
  setup() {
    const isCopied = ref(false);
    const mobileDrawerOpen = ref(false);
    const { localeIndex } = useData();
    const { user, isLoading, logout } = useAuth();
    const { staticData } = useNavigation();
    const activeAccount = computed(() => user.value?.activeAccount);
    const activeAvatarUrl = computed(
      () => activeAccount.value?.avatarUrl || user.value?.avatarUrl || "",
    );
    const activeDisplayName = computed(
      () => activeAccount.value?.displayName || user.value?.displayName || "",
    );
    const membershipPlanKey = computed(() => {
      const account = activeAccount.value;
      if (
        !user.value?.flags?.subscription ||
        account?.type.toLowerCase() === "organization"
      ) {
        return null;
      }

      const planKey = account?.subscriptionPlanKey?.trim().toLowerCase();
      return planKey && planKey !== "free" ? planKey : null;
    });
    const membershipPlanClass = computed(() => {
      const planKey = membershipPlanKey.value;
      if (!planKey) return "";
      return PLAN_STYLE_CLASSES[planKey] || "membership-plan--free";
    });
    const membershipPlanLabel = computed(() => {
      const planKey = membershipPlanKey.value;
      return planKey ? formatPlanLabel(planKey) : "";
    });
    const labels = computed(() => {
      const isZh = localeIndex.value === "zh";
      return isZh
        ? {
            account: "账户",
            login: "免费试用",
            dashboard: "控制台",
            guide: "指南",
            signOut: "退出登录",
            chat: "对话",
            video: "视频",
            logs: "日志",
            cost: "费用",
            usage: "用量",
            insurance: "保险",
            paygApi: "PAYG API",
            subscriptionApi: "订阅 API",
            platformApi: "平台 API",
            billing: "账单",
            settings: "设置",
          }
        : {
            account: "Account",
            login: "Try for Free",
            dashboard: "Dashboard",
            guide: "Guide",
            signOut: "Sign out",
            chat: "Chat",
            video: "Video",
            logs: "Logs",
            cost: "Cost",
            usage: "Usage",
            insurance: "Insurance",
            paygApi: "PAYG API",
            subscriptionApi: "Subscription API",
            platformApi: "Platform API",
            billing: "Billing",
            settings: "Settings",
          };
    });

    const handleClick = () => {
      if (isCopied.value || !inBrowser) return;
      const redirect = window.location.href;
      window.location.assign("https://zenmux.ai/login?redirect=" + encodeURIComponent(redirect));
      isCopied.value = true;
      setTimeout(() => {
        isCopied.value = false;
      }, 2000);
    };

    const goLogout = () => {
      logout();
    };

    const menuItems = computed<UserMenuItem[]>(() => {
      const organization = activeAccount.value?.type?.toLowerCase() === "organization";
      const canViewBilling = !organization || activeAccount.value?.role?.toLowerCase() === "admin";
      const items: UserMenuItem[] = [
        { label: labels.value.dashboard, slug: "platform", icon: "dashboard" },
      ];
      if (canViewBilling) items.push({ label: labels.value.billing, slug: "platform/billing", icon: "billing" });
      items.push(
        { label: labels.value.settings, slug: "platform/settings", icon: "settings" },
        { label: labels.value.guide, slug: "platform/pay-as-you-go?guide=1", icon: "guide" },
      );
      return items;
    });

    const goSettings = () => {
      if (inBrowser) {
        window.open("https://zenmux.ai/settings", "_blank");
      }
    };
    const goCredits = () => {
      if (inBrowser) {
        window.open("https://zenmux.ai/settings/credits", "_blank");
      }
    };
    const goApiKeys = () => {
      if (inBrowser) {
        window.open("https://zenmux.ai/settings/keys", "_blank");
      }
    };
    const goChat = () => {
      if (inBrowser) {
        window.open("https://zenmux.ai/settings/chat", "_blank");
      }
    };
    const goLogs = () => {
      if (inBrowser) {
        window.open("https://zenmux.ai/settings/activity", "_blank");
      }
    };

    const handleAction = (slug: string) => {
      if (inBrowser) {
        window.location.assign("https://zenmux.ai/" + slug);
      }
    };

    const getAvatarUrl = (url: string) => {
      if (!url) return "";
      if (url.startsWith("http://") || url.startsWith("https://")) {
        return url;
      }
      return `https://zenmux.ai/api/frontend/public/image/${url.replace(
        /^\/+/,
        "",
      )}`;
    };

    return {
      user,
      staticData,
      mobileDrawerOpen,
      isCopied,
      handleClick,
      goLogout,
      isLoading,
      labels,
      menuItems,
      goSettings,
      goCredits,
      goApiKeys,
      goChat,
      goLogs,
      handleAction,
      getAvatarUrl,
      activeAvatarUrl,
      activeDisplayName,
      membershipPlanKey,
      membershipPlanClass,
      membershipPlanLabel,
    };
  },
});
</script>
<style scoped>
.login-button {
  margin-right: -16px;
  display: flex;
  align-items: center;
  padding: 0 12px;
  line-height: var(--vp-nav-height);
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-1);
  transition: color 0.25s;
  cursor: pointer;

  button.el-button {
    background-color: #000;
    color: #fff;
    border: none;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 700;

    &:hover {
      background-color: #333;
    }
  }
}

.dark .login-button button.el-button {
  background-color: #ffffffe6;
  border: none;
  color: #000;

  &:hover {
    background-color: #ffffffcc;
  }
}

.user-avatar-trigger {
  width: 40px;
  height: 40px;
  margin-left: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.user-avatar-wrap {
  position: relative;
  display: block;
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
}

.user-avatar {
  box-sizing: border-box;
  width: 32px;
  height: 32px;
  border: 0.5px solid var(--zm-border-primary);
  border-radius: 50%;
  object-fit: cover;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-membership-ring-clip {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 1;
  width: 36px;
  height: 36px;
  overflow: hidden;
  clip-path: inset(0 0 20% 0);
  pointer-events: none;
  transform: translate(-50%, -50%);
}

.avatar-membership-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  box-sizing: border-box;
  width: 36px;
  height: 36px;
  border-width: 1.5px;
  border-style: solid;
  border-radius: 50%;
  transform: translate(-50%, -50%);
}

.membership-plan-tag {
  position: absolute;
  bottom: -6px;
  left: 50%;
  z-index: 2;
  display: flex;
  align-items: center;
  white-space: nowrap;
  transform: translateX(-50%) scale(0.7);
  transform-origin: center bottom;
}

.membership-plan-icon-wrap {
  position: relative;
  z-index: 1;
  display: flex;
  width: 21px;
  height: 21px;
  flex: 0 0 21px;
}

.membership-plan-icon-background {
  position: absolute;
  top: 44%;
  left: 51%;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #fff;
  transform: translate(-50%, -50%);
}

.membership-plan-icon {
  position: relative;
  z-index: 1;
  width: 21px;
  height: 21px;
  color: #fda829;
}

.membership-plan-label {
  box-sizing: border-box;
  height: 16px;
  margin-left: -10px;
  padding: 0 6px 0 12px;
  border-radius: 0 8px 8px 0;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  line-height: 14px;
}

.avatar-membership-ring.membership-plan--pro {
  border-color: #bd5d1a;
}

.membership-plan-label.membership-plan--pro {
  border: 0.5px solid rgba(0, 0, 0, 0.1);
  background: linear-gradient(156.66deg, #ff7402 -6.78%, #cd3100 154.9%);
}

.avatar-membership-ring.membership-plan--starter {
  border-color: #166cde;
}

.membership-plan-label.membership-plan--starter {
  border: 0.5px solid rgba(0, 0, 0, 0.1);
  background: linear-gradient(156.66deg, #267aff -6.78%, #0d4eb8 154.9%);
}

.avatar-membership-ring.membership-plan--max {
  border-color: #3a4777;
}

.membership-plan-label.membership-plan--max {
  border: 0.5px solid rgba(0, 0, 0, 0.1);
  background: linear-gradient(166.04deg, #415a9b 12.32%, #282e4c 179.9%);
  line-height: 15px;
}

.avatar-membership-ring.membership-plan--ultra {
  border-color: #292f36;
}

.membership-plan-label.membership-plan--ultra {
  background: linear-gradient(192.55deg, #4f5c7e -85.39%, #101114 112.86%);
  line-height: 16px;
}

.avatar-membership-ring.membership-plan--free {
  border-color: #e5e5e5;
}

.membership-plan-label.membership-plan--free {
  background: #e5e5e5;
  color: #000;
  line-height: 16px;
}

.text-avatar {
  background: #fff;
  color: #000;
  font-size: 14px;
  font-weight: 400;
  object-fit: contain;
}

.loading-icon {
  font-size: 22px;
  margin-left: 10px;
}

@media (max-width: 959px) {
  .login-button {
    margin-right: 0;
    padding: 0;
    line-height: 60px;
  }

  .login-button button.el-button {
    min-height: 32px;
    padding: 7px 12px;
    font-size: 14px;
  }

  .user-avatar-trigger {
    margin-left: 0;
    outline: none;
  }

  .user-avatar-wrap {
    width: 40px;
    height: 40px;
    flex-basis: 40px;
  }

  .user-avatar {
    position: absolute;
    top: 4px;
    left: 4px;
    width: 32px;
    height: 32px;
  }

  .avatar-membership-ring-clip {
    top: 0;
    left: 0;
    width: 40px;
    height: 36px;
    clip-path: none;
    transform: none;
  }

  .avatar-membership-ring {
    top: 20px;
    left: 20px;
    width: 36.5px;
    height: 36.5px;
  }

  .membership-plan-tag {
    bottom: 2px;
    transform: translateX(-50%);
  }

  .membership-plan-icon-wrap,
  .membership-plan-icon {
    width: 13px;
    height: 12px;
    flex-basis: 13px;
  }

  .membership-plan-icon-background {
    display: none;
  }

  .membership-plan-label {
    height: 12px;
    margin-left: -6px;
    padding: 0 4px 0 8px;
    border-radius: 0 20px 20px 0;
    font-size: 9px;
    font-weight: 700;
    line-height: normal;
    letter-spacing: -0.54px;
  }

  .membership-plan-label.membership-plan--max {
    background: linear-gradient(174.32deg, #465997 12.315%, #292e49 179.9%);
    line-height: normal;
  }

  .loading-icon {
    margin-left: 0;
  }
}

.user-menu-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 32px;
  min-width: 0;
}

.user-menu-icon {
  width: 16px;
  height: 16px;
  flex: 0 0 16px;
  color: #999;
}

.user-menu-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: #666;
  font-size: 14px;
  font-weight: 400;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:global(.docs-user-dropdown-popper.el-popper) {
  z-index: 9999;
}

:global(.docs-user-dropdown-popper.el-popper.is-light) {
  border: none;
  border-radius: 12px;
  background: transparent;
  box-shadow: none;
}

:global(.docs-user-dropdown-popper .el-popper__arrow) {
  display: none;
}

:global(.docs-user-dropdown-popper .el-scrollbar) {
  border-radius: 12px;
}

:global(.docs-user-dropdown-popper .el-dropdown-menu) {
  width: 260px;
  padding: 8px;
  border: none;
  border-radius: 16px;
  background: #fff;
  box-shadow:
    0 0 1px rgba(0, 0, 0, 0.17),
    0 14px 14px rgba(0, 0, 0, 0.05);
}

:global(.docs-user-dropdown-popper .el-dropdown-menu__item) {
  display: flex;
  align-items: center;
  height: 32px;
  padding: 0 12px;
  border-radius: 8px;
  color: #333;
  line-height: 32px;
}

:global(.docs-user-dropdown-popper .el-dropdown-menu__item:hover),
:global(.docs-user-dropdown-popper .el-dropdown-menu__item:focus) {
  background: #f2f2f2;
  color: #333;
}

:global(.docs-user-dropdown-popper .el-dropdown-menu__item--divided) {
  margin-top: 4px;
  border-top: 1px solid #ededed;
}

:global(.docs-user-dropdown-popper .el-dropdown-menu__item--divided::before) {
  display: none;
}

:global(.dark .docs-user-dropdown-popper .el-dropdown-menu) {
  background: #333;
  box-shadow:
    0 0 1px rgba(0, 0, 0, 0.5),
    0 14px 14px rgba(0, 0, 0, 0.22);
}

:global(.dark .docs-user-dropdown-popper .el-dropdown-menu__item:hover),
:global(.dark .docs-user-dropdown-popper .el-dropdown-menu__item:focus) {
  background: var(--zm-bg-primary);
}

:global(.dark .docs-user-dropdown-popper .el-dropdown-menu__item--divided) {
  border-top-color: #333;
}

:global(.dark .docs-user-dropdown-popper .user-menu-label) {
  color: var(--docs-navigation-primary);
}
:global(.dark .docs-user-dropdown-popper .user-menu-icon) {
  color: var(--zm-text-secondary);
}
:global(.dark .text-avatar) {
  background: #333;
  color: var(--docs-navigation-primary);
}
.docs-mobile-user-trigger { display: flex; align-items: center; justify-content: center; flex: 0 0 40px; width: 40px; height: 40px; padding: 0; border: 0; background: transparent; }
.docs-desktop-user-menu { display: none; }
@media (min-width: 1100px) {
  .docs-mobile-user-trigger { display: none; }
  .docs-desktop-user-menu { display: inline-flex; }
}
.mobile-user-avatar-wrap { width: 40px; height: 40px; flex-basis: 40px; }
.mobile-user-avatar-wrap .user-avatar { position: absolute; top: 4px; left: 4px; width: 32px; height: 32px; }
.mobile-user-avatar-wrap .avatar-membership-ring-clip, .mobile-user-avatar-wrap .avatar-membership-ring { width: 36px; height: 36px; }
.mobile-user-avatar-wrap .avatar-membership-ring { border-width: 1.5px; }
.mobile-user-avatar-wrap .membership-plan-tag { bottom: 2px; transform: translateX(-50%); }
</style>
