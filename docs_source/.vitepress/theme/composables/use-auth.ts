import { ref } from 'vue'
import axios from 'axios'
import { inBrowser } from 'vitepress'
import { info, logout as logoutApi } from '../../../component/server'
import { normalizeFlags, type UserFlags } from './user-flags'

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
  flags?: UserFlags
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
let identityReady: Promise<boolean> | undefined

// The generated account interceptor forces the production origin, even for absolute URLs.
const pre = inBrowser && window.location.hostname === 'pre.zenmux.ai'
const baseURL = pre ? 'https://pre.zenmux.ai' : 'https://zenmux.ai'
export const portalApi = axios.create({ baseURL, withCredentials: true, timeout: 5000 })
const accountApi = pre ? axios.create({ baseURL, withCredentials: true }) : axios
if (pre) {
  accountApi.interceptors.request.use(config => {
    const ctoken = document.cookie.split('; ').find(cookie => cookie.startsWith('ctoken='))?.split('=')[1]
    if (ctoken) config.params = { ...config.params, ctoken }
    return config
  })
}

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
  if (identityReady || !inBrowser) return identityReady
  const request = pre ? accountApi.get<{ success?: boolean; data?: unknown }>('/api/user/info') : info()
  identityReady = request
    .then((res) => {
      if (res.data.success !== true) return false
      user.value = normalizeUserInfo(res.data.data)
      // Only an explicit null confirms a guest. Network failures are inconclusive.
      return res.data.data === null || !!(user.value?.userId && (user.value.activeAccountId || user.value.accountId))
    })
    .catch(() => {
      user.value = null
      return false
    })
    .finally(() => {
      isLoading.value = false
    })
  return identityReady
}

function logout() {
  user.value = null
  if (inBrowser) {
    if (pre) accountApi.post('/api/user/logout')
    else logoutApi()
  }
}

async function switchAccount(accountId: string) {
  if (!inBrowser || !accountId || accountId === (user.value?.activeAccountId || user.value?.activeAccount?.accountId || user.value?.accountId)) return
  const response = await accountApi.post<{ success?: boolean }>(
    baseURL + '/api/organization/context/switch',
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
  return { user, isLoading, logout, switchAccount, identityReady: fetchUser() }
}
