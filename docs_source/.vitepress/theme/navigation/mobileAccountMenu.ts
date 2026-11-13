// Shared by Home, Next and Docs. Keep entry order and access aligned with the console.
export interface MobileAccountAccess {
  enabled: boolean;
  imageStudio: boolean;
  video: boolean;
  agents: boolean;
  personal: boolean;
  billing: boolean;
  organizationAdmin: boolean;
  enterpriseHub: boolean;
  inviteEarn: boolean;
  friends: boolean;
  campusAmbassador: boolean;
  giftCenter: boolean;
}

export const mobileAccountIconNames = [
  'Chat',
  'IconImage_studio',
  'IconVideo',
  'IconAgent',
  'Usage',
  'Costs',
  'IconInsurance',
  'Logs',
  'IconPay_as_you_go',
  'IconSubscriptionWallet',
  'IconKeychain',
  'IconBilling',
  'IconUser_group',
  'IconBusiness',
  'IconDashboard',
  'IconGiftcard',
  'IconSetting_01',
] as const;

export interface MobileAccountEntry {
  key: string;
  path: string;
  icon: (typeof mobileAccountIconNames)[number];
  labelId: string;
  defaultMessage: string;
  zh: string;
}

export function getMobileAccountMenu(
  access: MobileAccountAccess,
): MobileAccountEntry[][] {
  if (!access.enabled) return [];
  const studio: MobileAccountEntry[] = [
    {
      key: 'chat',
      path: '/platform/chat?newChat=true',
      icon: 'Chat',
      labelId: 'common.menu.chat',
      defaultMessage: 'Chat',
      zh: '对话',
    },
  ];
  if (access.imageStudio) {
    studio.push({
      key: 'image',
      path: '/platform/image',
      icon: 'IconImage_studio',
      labelId: 'common.menu.image',
      defaultMessage: 'Image',
      zh: '图像',
    });
  }
  if (access.video) {
    studio.push({
      key: 'video',
      path: '/platform/video',
      icon: 'IconVideo',
      labelId: 'common.menu.video',
      defaultMessage: 'Video',
      zh: '视频',
    });
  }
  if (access.agents) {
    studio.push({
      key: 'agents',
      path: '/platform/agents',
      icon: 'IconAgent',
      labelId: 'common.menu.agents',
      defaultMessage: 'Agents',
      zh: '智能体',
    });
  }
  const activity: MobileAccountEntry[] = [
    {
      key: 'usage',
      path: '/platform/usage',
      icon: 'Usage',
      labelId: 'common.menu.usage',
      defaultMessage: 'Usage',
      zh: '用量',
    },
    {
      key: 'cost',
      path: '/platform/cost',
      icon: 'Costs',
      labelId: 'common.menu.cost',
      defaultMessage: 'Cost',
      zh: '费用',
    },
    {
      key: 'insurance',
      path: '/platform/insurance',
      icon: 'IconInsurance',
      labelId: 'common.menu.insurance',
      defaultMessage: 'Insurance',
      zh: '保险',
    },
    {
      key: 'logs',
      path: '/platform/logs',
      icon: 'Logs',
      labelId: 'common.menu.logs',
      defaultMessage: 'Logs',
      zh: '日志',
    },
  ];
  const manage: MobileAccountEntry[] = [
    {
      key: 'payg',
      path: '/platform/pay-as-you-go',
      icon: 'IconPay_as_you_go',
      labelId: 'common.menu.paygApi',
      defaultMessage: 'PAYG API',
      zh: 'PAYG API',
    },
  ];
  if (access.personal) {
    manage.push({
      key: 'subscription',
      path: '/platform/subscription',
      icon: 'IconSubscriptionWallet',
      labelId: 'common.menu.subscriptionApi',
      defaultMessage: 'Subscription API',
      zh: '订阅 API',
    });
  }
  manage.push({
    key: 'platformApi',
    path: '/platform/management',
    icon: 'IconKeychain',
    labelId: 'common.menu.managementApi',
    defaultMessage: 'Platform API',
    zh: '平台 API',
  });
  if (access.billing) {
    manage.push({
      key: 'billing',
      path: '/platform/billing',
      icon: 'IconBilling',
      labelId: 'common.menu.billing',
      defaultMessage: 'Billing',
      zh: '账单',
    });
  }
  if (access.organizationAdmin) {
    manage.push({
      key: 'members',
      path: '/platform/members',
      icon: 'IconUser_group',
      labelId: 'common.menu.members',
      defaultMessage: 'Members',
      zh: '成员',
    });
  }
  if (access.enterpriseHub) {
    manage.push({
      key: 'enterpriseHub',
      path: '/platform/enterprise-hub',
      icon: 'IconBusiness',
      labelId: 'common.menu.enterpriseHub',
      defaultMessage: 'Enterprise Hub',
      zh: '企业中心',
    });
  }
  if (access.inviteEarn) {
    manage.push({
      key: 'inviteEarn',
      path: '/platform/invite-earn',
      icon: 'IconDashboard',
      labelId: 'common.menu.friendsHub',
      defaultMessage: 'Friends Hub',
      zh: '好友中心',
    });
  }
  if (access.friends) {
    manage.push({
      key: 'friends',
      path: '/platform/friends-hub',
      icon: 'IconDashboard',
      labelId: 'common.menu.friendsHub',
      defaultMessage: 'Friends Hub',
      zh: '好友中心',
    });
  }
  if (access.campusAmbassador) {
    manage.push({
      key: 'campus',
      path: '/platform/campus-hub',
      icon: 'IconDashboard',
      labelId: 'common.menu.campusHub',
      defaultMessage: 'Campus Hub',
      zh: '校园中心',
    });
  }
  if (access.giftCenter) {
    manage.push({
      key: 'rewards',
      path: '/platform/gift-center',
      icon: 'IconGiftcard',
      labelId: 'common.menu.giftCenter',
      defaultMessage: 'Rewards',
      zh: '奖励',
    });
  }
  manage.push({
    key: 'settings',
    path: '/platform/settings',
    icon: 'IconSetting_01',
    labelId: 'common.menu.settings',
    defaultMessage: 'Settings',
    zh: '设置',
  });
  return [studio, activity, manage];
}
