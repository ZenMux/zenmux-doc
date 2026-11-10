import { ref } from 'vue'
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
  flags?: {
    subscription?: boolean
    subscriptionInsider?: boolean
    internalMember?: boolean
    viewImageStudio?: boolean
    view_image_studio?: boolean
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
}

interface UserInfoPayload {
  userId?: unknown
  accountId?: unknown
  loginType?: unknown
  avatarUrl?: unknown
  displayName?: unknown
  email?: unknown
  activeAccount?: unknown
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

export function useAuth() {
  fetchUser()
  return { user, isLoading, logout }
}
