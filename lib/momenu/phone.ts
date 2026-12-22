const ANGOLAN_MOBILE_PATTERN = /^9\d{8}$/

/**
 * Returns the phone in the `244XXXXXXXXX` format MoMenu expects, or null when
 * it is not a valid Angolan mobile number.
 */
export function normalizeMomenuPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '')
  if (!digits) return null

  let local = digits
  if (local.startsWith('244')) local = local.slice(3)
  local = local.replace(/^0+/, '')

  if (!ANGOLAN_MOBILE_PATTERN.test(local)) return null
  return `244${local}`
}

/** MoMenu customer.phone uses the local format without the country code. */
export function localPhone(normalized: string): string {
  return normalized.startsWith('244') ? normalized.slice(3) : normalized
}
