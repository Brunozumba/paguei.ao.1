import {
  MOMENU_FEE_PERCENT,
  PAGUEI_FEE_PERCENT,
  SPLIT_MIN_LEG_CENTS,
} from '@/lib/paguei/constants'

export type SplitBreakdown = {
  grossCents: number
  momenuFeeCents: number
  netCents: number
  pagueiFeeCents: number
  beneficiaryCents: number
}

/**
 * Reproduz a repartição que a MoMenu aplica no split: 2% do bruto fica com a
 * MoMenu, e o líquido divide-se entre a comissão do Paguei (M) e o vendedor (M1).
 */
export function computeSplit(amountCents: number): SplitBreakdown {
  const grossCents = Math.max(0, Math.round(amountCents))
  const momenuFeeCents = Math.round((grossCents * MOMENU_FEE_PERCENT) / 100)
  const netCents = grossCents - momenuFeeCents
  const pagueiFeeCents = Math.round((netCents * PAGUEI_FEE_PERCENT) / 100)
  return {
    grossCents,
    momenuFeeCents,
    netCents,
    pagueiFeeCents,
    beneficiaryCents: netCents - pagueiFeeCents,
  }
}

export function isSplitAmountAllowed(amountCents: number): boolean {
  const breakdown = computeSplit(amountCents)
  return (
    breakdown.pagueiFeeCents >= SPLIT_MIN_LEG_CENTS &&
    breakdown.beneficiaryCents >= SPLIT_MIN_LEG_CENTS
  )
}

export function normalizeIban(raw: string): string {
  return raw.replace(/[\s-]+/g, '').toUpperCase()
}

/** IBAN angolano: AO + 23 dígitos, com dígitos de controlo válidos (mod 97). */
export function isValidAngolanIban(raw: string): boolean {
  const iban = normalizeIban(raw)
  if (!/^AO\d{23}$/.test(iban)) return false

  const rearranged = `${iban.slice(4)}${iban.slice(0, 4)}`
  const numeric = rearranged.replace(/[A-Z]/g, (letter) =>
    String(letter.charCodeAt(0) - 55),
  )
  let remainder = 0
  for (const digit of numeric) {
    remainder = (remainder * 10 + Number(digit)) % 97
  }
  return remainder === 1
}

export function normalizeNif(raw: string): string {
  return raw.replace(/[\s.-]+/g, '').toUpperCase()
}

export function isValidBeneficiaryNif(raw: string): boolean {
  const nif = normalizeNif(raw)
  return /^[A-Z0-9]{9,14}$/.test(nif) && !/^9+$/.test(nif)
}

export type PayoutProfile = {
  payoutIban: string | null
  payoutName: string | null
  payoutNif: string | null
}

export function isPayoutConfigured(profile: PayoutProfile): boolean {
  return Boolean(
    profile.payoutIban &&
      isValidAngolanIban(profile.payoutIban) &&
      profile.payoutName &&
      profile.payoutName.trim().length >= 2 &&
      profile.payoutNif &&
      isValidBeneficiaryNif(profile.payoutNif),
  )
}
