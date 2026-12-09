const invitePath = /^\/join(?:\/[A-HJ-NP-Z2-9]{8})?$/

export function inviteReturnPath(value: string | null | undefined): string | null {
  if (!value) return null
  const path = value.split('?')[0]?.split('#')[0] ?? ''
  return invitePath.test(path) ? path : null
}
