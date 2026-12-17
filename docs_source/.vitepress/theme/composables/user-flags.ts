// The account parser and menu validator must agree on which /api/user/info flags exist.
export const userFlagKeys = [
  'subscription',
  'subscriptionInsider',
  'internalMember',
  'viewImageStudio',
  'view_image_studio',
  'kolMember',
  'friends',
  'campusAmbassador',
  'enterpriseVerified',
] as const

export type UserFlags = Partial<Record<(typeof userFlagKeys)[number], boolean>>

export function normalizeFlags(value: unknown): UserFlags | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const flags: UserFlags = {}
  const payload = value as Record<string, unknown>
  for (const key of userFlagKeys) {
    const flag = payload[key]
    if (typeof flag === 'boolean') flags[key] = flag
  }
  return flags
}
