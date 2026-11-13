import { ref } from 'vue'
import axios from 'axios'
import { inBrowser } from 'vitepress'
import { info, logout as logoutApi } from '../../../component/server'

export interface UserInfo {
  userId: string
  accountId: string
  loginType: string
  avatarUrl: string
  displayName: string
  email: string
  activeAccount?: AccountContext
  activeAccountId?: string
  accounts?: AccountContext[]
  inWhiteList?: boolean
  flags?: {
    subscription?: boolean
    subscriptionInsider?: boolean
    internalMember?: boolean
    viewImageStudio?: boolean
    view_image_studio?: boolean
    kolMember?: boolean
    friends?: boolean
    campusAmbassador?: boolean
    enterpriseVerified?: boolean
  }
}

export interface AccountContext {
  accountId: string
  type: string
  role?: string
  displayName: string
  avatarUrl: string
  subscriptionPlanKey?: string | null
  subscriptionExpireAt?: string | null
}

interface AccountContextPayload {
  accountId?: unknown
  type?: unknown
  role?: unknown
  displayName?: unknown
  avatarUrl?: unknown
  subscriptionPlanKey?: unknown
  subscriptionExpireAt?: unknown
}

interface UserFlagsPayload {
  subscription?: unknown
  subscriptionInsider?: unknown
  internalMember?: unknown
  viewImageStudio?: unknown
  view_image_studio?: unknown
  kolMember?: unknown
  friends?: unknown
  campusAmbassador?: unknown
  enterpriseVerified?: unknown
}

interface UserInfoPayload {
  userId?: unknown
  accountId?: unknown
  loginType?: unknown
  avatarUrl?: unknown
  displayName?: unknown
  email?: unknown
  activeAccount?: unknown
  activeAccountId?: unknown
  accounts?: unknown
  inWhiteList?: unknown
  flags?: unknown
}

const user = ref<UserInfo | null>(null)
const isLoading = ref(true)
let fetched = false

function readString(value: unknown) {
  return typeof value === 'string' ? value : ''
}

function readOptionalString(value: unknown) {
  if (typeof value === 'string' || value === null) return value
  return undefined
}

function readOptionalBoolean(value: unknown) {
  return typeof value === 'boolean' ? value : undefined
}

function normalizeAccount(value: unknown): AccountContext | undefined {
  if (typeof value !== 'object' || value === null) return undefined

  const account = value as AccountContextPayload
  return {
    accountId: readString(account.accountId),
    type: readString(account.type),
    role: readString(account.role),
    displayName: readString(account.displayName),
    avatarUrl: readString(account.avatarUrl),
    subscriptionPlanKey: readOptionalString(account.subscriptionPlanKey),
    subscriptionExpireAt: readOptionalString(account.subscriptionExpireAt),
  }
}

function normalizeFlags(value: unknown): UserInfo['flags'] {
  if (typeof value !== 'object' || value === null) return undefined

  const flags = value as UserFlagsPayload
  return {
    subscription: readOptionalBoolean(flags.subscription),
    subscriptionInsider: readOptionalBoolean(flags.subscriptionInsider),
    internalMember: readOptionalBoolean(flags.internalMember),
    viewImageStudio: readOptionalBoolean(flags.viewImageStudio),
    view_image_studio: readOptionalBoolean(flags.view_image_studio),
    kolMember: readOptionalBoolean(flags.kolMember),
    friends: readOptionalBoolean(flags.friends),
    campusAmbassador: readOptionalBoolean(flags.campusAmbassador),
    enterpriseVerified: readOptionalBoolean(flags.enterpriseVerified),
  }
}

function normalizeUserInfo(value: unknown): UserInfo | null {
  if (typeof value !== 'object' || value === null) return null

  const payload = value as UserInfoPayload
  return {
    userId: readString(payload.userId),
    accountId: readString(payload.accountId),
    loginType: readString(payload.loginType),
    avatarUrl: readString(payload.avatarUrl),
    displayName: readString(payload.displayName),
    email: readString(payload.email),
    activeAccount: normalizeAccount(payload.activeAccount),
    activeAccountId: readString(payload.activeAccountId),
    accounts: Array.isArray(payload.accounts)
      ? payload.accounts.flatMap((value: unknown) => {
          const account = normalizeAccount(value)
          return account?.accountId ? [account] : []
        })
      : undefined,
    inWhiteList: readOptionalBoolean(payload.inWhiteList),
    flags: normalizeFlags(payload.flags),
  }
}

function fetchUser() {
  if (fetched || !inBrowser) return
  fetched = true
  info()
    .then((res) => {
      if (res.data.success) {
        user.value = normalizeUserInfo(res.data.data)
      }
    })
    .catch(() => { user.value = null })
    .finally(() => {
      isLoading.value = false
    })
}

function logout() {
  user.value = null
  if (inBrowser) {
    logoutApi()
  }
}

async function switchAccount(accountId: string) {
  if (!inBrowser || !accountId || accountId === (user.value?.activeAccountId || user.value?.activeAccount?.accountId || user.value?.accountId)) return
  const response = await axios.post<{ success?: boolean }>(
    'https://zenmux.ai/api/organization/context/switch',
    { accountId },
    { withCredentials: true },
  )
  if (response.data.success !== true) throw new Error('Switch account failed')
  const timestamp = Date.now()
  const event = { type: 'account-context-changed', eventId: `${timestamp}-${Math.random().toString(36).slice(2)}`, accountId, timestamp }
  try {
    localStorage.setItem('ZENMUX_ACCOUNT_CONTEXT_CHANGED', JSON.stringify(event))
  } catch { /* Reload still obtains the active account when storage is unavailable. */ }
  window.location.reload()
}

export function useAuth() {
  fetchUser()
  return { user, isLoading, logout, switchAccount }
}
