import { z } from 'zod'
import { normalizeMomenuPhone } from '@/lib/momenu/phone'
import {
  MAX_AMOUNT_CENTS,
  MIN_AMOUNT_CENTS,
  PAYMENT_DESCRIPTION_MAX_LENGTH,
  PAYMENT_REFERENCE_MAX_LENGTH,
  type PaymentMethod,
} from './constants'
import { formatKz } from './format'

const customerSchema = z.object({
  name: z.string().trim().max(120).optional(),
  nif: z.string().trim().max(20).optional(),
  email: z.string().trim().max(160).optional(),
})

const paymentSchema = z.object({
  amount: z.number({ error: 'O campo amount tem de ser um número em Kwanzas.' }),
  method: z.enum(['mcx', 'reference'], {
    error: 'O campo method aceita "mcx" ou "reference".',
  }).optional(),
  phone: z.string({ error: 'Indica o telemóvel do cliente no campo phone.' }).trim().min(1).max(24),
  description: z.string().trim().max(PAYMENT_DESCRIPTION_MAX_LENGTH).optional(),
  reference: z.string().trim().max(PAYMENT_REFERENCE_MAX_LENGTH).optional(),
  customer: customerSchema.optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  idempotencyKey: z.string().trim().max(120).optional(),
})

export type ValidatedPaymentPayload = {
  amountCents: number
  method: PaymentMethod
  phone: string
  description: string
  reference: string | null
  customer: { name: string | null; nif: string | null; email: string | null } | null
  metadata: Record<string, unknown> | null
  idempotencyKey: string | null
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string }

const NIF_PATTERN = /^[A-Z0-9]{7,14}$/
const IDEMPOTENCY_PATTERN = /^[A-Za-z0-9._:-]{8,120}$/

function validateIdempotencyKey(raw: string | null | undefined): ValidationResult<string | null> {
  if (!raw) return { ok: true, data: null }
  if (!IDEMPOTENCY_PATTERN.test(raw)) {
    return {
      ok: false,
      code: 'INVALID_IDEMPOTENCY_KEY',
      message: 'A Idempotency-Key deve ter entre 8 e 120 caracteres (letras, números, . _ : -).',
    }
  }
  return { ok: true, data: raw }
}

export function validateAmountCents(cents: number | null): ValidationResult<number> {
  if (cents === null || !Number.isFinite(cents) || cents <= 0) {
    return { ok: false, code: 'INVALID_AMOUNT', message: 'Indica um valor válido em Kwanzas.' }
  }
  if (cents < MIN_AMOUNT_CENTS) {
    return {
      ok: false,
      code: 'BELOW_MINIMUM',
      message: `O valor mínimo é ${formatKz(MIN_AMOUNT_CENTS)}.`,
    }
  }
  if (cents > MAX_AMOUNT_CENTS) {
    return {
      ok: false,
      code: 'ABOVE_MAXIMUM',
      message: `O valor máximo é ${formatKz(MAX_AMOUNT_CENTS)}.`,
    }
  }
  return { ok: true, data: cents }
}

export function kzToCents(amount: number): number | null {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) return null
  const cents = Math.round(amount * 100)
  if (!Number.isSafeInteger(cents)) return null
  if (Math.abs(amount * 100 - cents) > 0.0001) return null
  return cents
}

export function validatePaymentPayload(
  raw: unknown,
  headerIdempotencyKey?: string | null,
): ValidationResult<ValidatedPaymentPayload> {
  const parsed = paymentSchema.safeParse(raw)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const field = issue?.path?.join('.') || 'pedido'
    return {
      ok: false,
      code: 'INVALID_PAYLOAD',
      message: `Campo inválido: ${field}. ${issue?.message ?? ''}`.trim(),
    }
  }

  const input = parsed.data
  const amountCents = kzToCents(input.amount)
  const amountCheck = validateAmountCents(amountCents)
  if (!amountCheck.ok) return amountCheck

  const phone = normalizeMomenuPhone(input.phone)
  if (!phone) {
    return {
      ok: false,
      code: 'INVALID_PHONE',
      message: 'Indica um número angolano válido, por exemplo 923456789.',
    }
  }

  let nif: string | null = input.customer?.nif?.toUpperCase() || null
  if (nif && !NIF_PATTERN.test(nif)) {
    return {
      ok: false,
      code: 'INVALID_NIF',
      message: 'O NIF deve ter 9 a 14 caracteres alfanuméricos.',
    }
  }
  const email = input.customer?.email?.toLowerCase() || null
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, code: 'INVALID_EMAIL', message: 'O email do cliente é inválido.' }
  }

  let metadata: Record<string, unknown> | null = input.metadata ?? null
  if (metadata) {
    if (Object.keys(metadata).length > 50) {
      return {
        ok: false,
        code: 'INVALID_METADATA',
        message: 'metadata aceita no máximo 50 chaves.',
      }
    }
    if (JSON.stringify(metadata).length > 4000) {
      return {
        ok: false,
        code: 'INVALID_METADATA',
        message: 'metadata é demasiado grande (máximo 4 KB).',
      }
    }
  }

  const headerKey = headerIdempotencyKey?.trim() || null
  const bodyKey = input.idempotencyKey?.trim() || null
  if (headerKey && bodyKey && headerKey !== bodyKey) {
    return {
      ok: false,
      code: 'IDEMPOTENCY_KEY_MISMATCH',
      message: 'Usa a mesma Idempotency-Key no header e no corpo, ou apenas num deles.',
    }
  }
  const keyCheck = validateIdempotencyKey(headerKey ?? bodyKey)
  if (!keyCheck.ok) return keyCheck

  const customerName = input.customer?.name?.trim() || null

  return {
    ok: true,
    data: {
      amountCents: amountCheck.data,
      method: input.method ?? 'mcx',
      phone,
      description: input.description?.trim() || 'Pagamento',
      reference: input.reference?.trim() || null,
      customer:
        customerName || nif || email
          ? { name: customerName, nif, email }
          : null,
      metadata,
      idempotencyKey: keyCheck.data,
    },
  }
}

const linkSchema = z.object({
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().max(280).optional(),
  amount: z.number().optional(),
})

export type ValidatedLinkPayload = {
  title: string
  description: string | null
  amountCents: number | null
}

export function validateLinkPayload(raw: unknown): ValidationResult<ValidatedLinkPayload> {
  const parsed = linkSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      ok: false,
      code: 'INVALID_PAYLOAD',
      message: 'Indica um título entre 2 e 80 caracteres e, se quiseres, um valor em Kwanzas.',
    }
  }
  const input = parsed.data
  let amountCents: number | null = null
  if (input.amount !== undefined && input.amount !== null) {
    const cents = kzToCents(input.amount)
    const check = validateAmountCents(cents)
    if (!check.ok) return check
    amountCents = check.data
  }
  return {
    ok: true,
    data: {
      title: input.title,
      description: input.description?.trim() || null,
      amountCents,
    },
  }
}
