export type MomenuSplit = {
  iban: string | null
  status: string
  grossCents: number | null
  feeCents: number | null
  netCents: number | null
  platformFeeCents: number | null
  beneficiaryCents: number | null
  reason: string | null
  platformInvoiceUrl: string | null
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

function kzToCents(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.round(value * 100)
    : null
}

/** Lê o objeto `split` que a MoMenu devolve na criação, no estado e no webhook. */
export function parseMomenuSplit(value: unknown): MomenuSplit | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  const split = value as Record<string, unknown>

  return {
    iban: asString(split.iban),
    status: asString(split.status)?.toLowerCase() ?? 'pending',
    grossCents: kzToCents(split.grossAmount),
    feeCents: kzToCents(split.feeAmount),
    netCents: kzToCents(split.netAmount),
    platformFeeCents: kzToCents(split.platformAmount),
    beneficiaryCents: kzToCents(split.beneficiaryAmount),
    reason: asString(split.reason),
    platformInvoiceUrl: asString(split.platformInvoiceUrl),
  }
}
