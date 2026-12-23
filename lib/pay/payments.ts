import { and, desc, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { payPayments } from '@/lib/db/schema'
import {
  createMomenuMcxPayment,
  createMomenuReferencePayment,
  type CreatedMomenuPayment,
} from '@/lib/momenu/client'
import type { PaymentMethod, PaymentSource } from './constants'
import { generatePaymentId } from './ids'
import type { PaymentApiObject } from './types'
import { dispatchEventsInBackground } from './webhooks'

export type PaymentRow = typeof payPayments.$inferSelect

export type PaymentCustomerInput = {
  name?: string | null
  nif?: string | null
  email?: string | null
}

export type CreatePaymentInput = {
  userId: string
  method: PaymentMethod
  amountCents: number
  phone: string
  description: string
  reference?: string | null
  customer?: PaymentCustomerInput | null
  metadata?: Record<string, unknown> | null
  linkId?: string | null
  apiKeyId?: string | null
  source: PaymentSource
  idempotencyKey?: string | null
}

export type CreatePaymentResult =
  | { ok: true; payment: PaymentRow; replayed: boolean }
  | {
      ok: false
      error: string
      code: string
      kind: 'config' | 'provider' | 'unknown'
      payment: PaymentRow | null
    }

export function parseMetadata(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
    return null
  } catch {
    return null
  }
}

export function serializePayment(row: PaymentRow): PaymentApiObject {
  const amountCents = Number(row.amountCents)
  const hasBankReference = Boolean(row.entity && row.referenceNumber)
  return {
    id: row.id,
    object: 'payment',
    status: row.status,
    method: row.method,
    amount: Math.round(amountCents) / 100,
    amountCents,
    currency: 'AOA',
    description: row.description,
    reference: row.reference,
    phone: row.phoneNumber,
    customer: {
      name: row.customerName,
      nif: row.customerNif,
      email: row.customerEmail,
    },
    metadata: parseMetadata(row.metadata),
    paymentLinkId: row.linkId,
    source: row.source,
    bankReference: hasBankReference
      ? {
          entity: row.entity as string,
          referenceNumber: row.referenceNumber as string,
          dueDate: row.dueDate,
        }
      : null,
    invoiceUrl: row.invoiceUrl,
    failureReason: row.failureReason,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  }
}

export async function getPaymentForUser(
  userId: string,
  paymentId: string,
): Promise<PaymentRow | null> {
  const [row] = await db
    .select()
    .from(payPayments)
    .where(and(eq(payPayments.userId, userId), eq(payPayments.id, paymentId)))
    .limit(1)
  return row ?? null
}

export async function listPaymentsForUser(
  userId: string,
  options: { status?: string | null; linkId?: string | null; limit?: number } = {},
): Promise<PaymentRow[]> {
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 100)
  const conditions = [eq(payPayments.userId, userId)]
  if (options.status && ['pending', 'paid', 'failed'].includes(options.status)) {
    conditions.push(eq(payPayments.status, options.status))
  }
  if (options.linkId) conditions.push(eq(payPayments.linkId, options.linkId))

  return db
    .select()
    .from(payPayments)
    .where(and(...conditions))
    .orderBy(desc(payPayments.createdAt))
    .limit(limit)
}

async function findByIdempotencyKey(
  userId: string,
  idempotencyKey: string,
): Promise<PaymentRow | null> {
  const [row] = await db
    .select()
    .from(payPayments)
    .where(and(eq(payPayments.userId, userId), eq(payPayments.idempotencyKey, idempotencyKey)))
    .limit(1)
  return row ?? null
}

/**
 * Locks the payment row and moves it to paid exactly once. Returns
 * `newlyPaid: true` only for the transition that actually changed the status,
 * so webhooks are never emitted twice for the same payment.
 */
export async function settlePaymentPaid(
  paymentId: string,
  options: { invoiceUrl?: string | null; paidAt?: Date } = {},
): Promise<{ payment: PaymentRow; newlyPaid: boolean } | null> {
  return db.transaction(async (tx) => {
    const [payment] = await tx
      .select()
      .from(payPayments)
      .where(eq(payPayments.id, paymentId))
      .for('update')

    if (!payment) return null
    const paidAt = options.paidAt ?? new Date()
    const invoiceUrl = options.invoiceUrl ?? payment.invoiceUrl

    if (payment.status === 'paid') {
      const nextInvoice = options.invoiceUrl && options.invoiceUrl !== payment.invoiceUrl
      if (nextInvoice) {
        const [updated] = await tx
          .update(payPayments)
          .set({ invoiceUrl: options.invoiceUrl, updatedAt: new Date() })
          .where(eq(payPayments.id, payment.id))
          .returning()
        return { payment: updated, newlyPaid: false }
      }
      return { payment, newlyPaid: false }
    }

    const [updated] = await tx
      .update(payPayments)
      .set({
        status: 'paid',
        paidAt,
        invoiceUrl,
        failureReason: null,
        updatedAt: paidAt,
      })
      .where(eq(payPayments.id, payment.id))
      .returning()

    return { payment: updated, newlyPaid: true }
  })
}

export async function markPaymentFailed(
  paymentId: string,
  reason: string | null,
): Promise<{ payment: PaymentRow; newlyFailed: boolean } | null> {
  const [updated] = await db
    .update(payPayments)
    .set({ status: 'failed', failureReason: reason, updatedAt: new Date() })
    .where(and(eq(payPayments.id, paymentId), eq(payPayments.status, 'pending')))
    .returning()

  if (updated) return { payment: updated, newlyFailed: true }

  const [existing] = await db
    .select()
    .from(payPayments)
    .where(eq(payPayments.id, paymentId))
    .limit(1)
  return existing ? { payment: existing, newlyFailed: false } : null
}

export async function updatePaymentProviderData(
  paymentId: string,
  created: Extract<CreatedMomenuPayment, { ok: true }>,
): Promise<PaymentRow> {
  const [updated] = await db
    .update(payPayments)
    .set({
      momenuTransactionId: created.transactionId,
      momenuOperationId: created.operationId,
      referenceNumber: created.referenceNumber,
      entity: created.entity,
      dueDate: created.dueDate,
      invoiceUrl: created.invoiceUrl,
      updatedAt: new Date(),
    })
    .where(eq(payPayments.id, paymentId))
    .returning()
  return updated
}

export async function createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
  if (input.idempotencyKey) {
    const existing = await findByIdempotencyKey(input.userId, input.idempotencyKey)
    if (existing) return { ok: true, payment: existing, replayed: true }
  }

  const paymentId = generatePaymentId()
  const [inserted] = await db
    .insert(payPayments)
    .values({
      id: paymentId,
      userId: input.userId,
      linkId: input.linkId ?? null,
      apiKeyId: input.apiKeyId ?? null,
      source: input.source,
      method: input.method,
      status: 'pending',
      amountCents: input.amountCents,
      description: input.description,
      reference: input.reference?.trim() || null,
      phoneNumber: input.phone,
      customerName: input.customer?.name?.trim() || null,
      customerNif: input.customer?.nif?.trim() || null,
      customerEmail: input.customer?.email?.trim() || null,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      idempotencyKey: input.idempotencyKey ?? null,
    })
    .onConflictDoNothing()
    .returning()

  if (!inserted) {
    if (input.idempotencyKey) {
      const duplicate = await findByIdempotencyKey(input.userId, input.idempotencyKey)
      if (duplicate) return { ok: true, payment: duplicate, replayed: true }
    }
    return {
      ok: false,
      error: 'Não foi possível registar o pagamento. Tenta novamente.',
      code: 'PAYMENT_CREATE_FAILED',
      kind: 'unknown',
      payment: null,
    }
  }

  const momenuInput = {
    paymentId: inserted.id,
    amountCents: input.amountCents,
    phone: input.phone,
    productName: input.description,
    merchantReference: input.reference ?? null,
    customer: {
      name: input.customer?.name ?? null,
      nif: input.customer?.nif ?? null,
    },
  }

  const created =
    input.method === 'mcx'
      ? await createMomenuMcxPayment(momenuInput)
      : await createMomenuReferencePayment(momenuInput)

  if (!created.ok) {
    const failed = await markPaymentFailed(inserted.id, created.code ?? 'request_failed')
    const payment = failed?.payment ?? inserted
    dispatchEventsInBackground(input.userId, [
      { type: 'payment.created', data: { payment: serializePayment(payment) } },
      { type: 'payment.failed', data: { payment: serializePayment(payment) } },
    ])
    return {
      ok: false,
      error: created.message,
      code: created.code ?? 'PAYMENT_PROVIDER_ERROR',
      kind: created.kind === 'config' ? 'config' : created.kind === 'provider' ? 'provider' : 'unknown',
      payment,
    }
  }

  let payment = await updatePaymentProviderData(inserted.id, created)

  if (created.status === 'paid') {
    const settled = await settlePaymentPaid(payment.id, { invoiceUrl: created.invoiceUrl })
    if (settled) payment = settled.payment
  } else if (created.status === 'failed') {
    const failed = await markPaymentFailed(payment.id, created.failureReason ?? 'failed')
    if (failed) payment = failed.payment
  }

  const serialized = serializePayment(payment)
  const events: Array<{ type: string; data: Record<string, unknown> }> = [
    { type: 'payment.created', data: { payment: serialized } },
  ]
  if (payment.status === 'paid') {
    events.push({ type: 'payment.confirmed', data: { payment: serialized } })
  } else if (payment.status === 'failed') {
    events.push({ type: 'payment.failed', data: { payment: serialized } })
  }
  dispatchEventsInBackground(input.userId, events)

  return { ok: true, payment, replayed: false }
}

/**
 * Reads the stored order state once from MoMenu and applies the outcome. Only
 * used for pending payments, never in a tight loop.
 */
export async function syncPendingPayment(
  payment: PaymentRow,
): Promise<{ payment: PaymentRow; changed: boolean }> {
  const { getMomenuPaymentStatus, isMomenuConfigured } = await import('@/lib/momenu/client')
  if (payment.status !== 'pending' || !payment.momenuTransactionId || !isMomenuConfigured()) {
    return { payment, changed: false }
  }

  const status = await getMomenuPaymentStatus(payment.momenuTransactionId)
  if (!status.ok) return { payment, changed: false }

  if (status.status === 'paid') {
    const settled = await settlePaymentPaid(payment.id, {
      invoiceUrl: status.invoiceUrl,
      paidAt: status.paidAt ? new Date(status.paidAt) : undefined,
    })
    if (!settled) return { payment, changed: false }
    if (settled.newlyPaid) {
      dispatchEventsInBackground(payment.userId, [
        { type: 'payment.confirmed', data: { payment: serializePayment(settled.payment) } },
      ])
    }
    return { payment: settled.payment, changed: settled.newlyPaid }
  }

  if (status.status === 'failed') {
    const failed = await markPaymentFailed(payment.id, status.failureReason ?? 'failed')
    if (!failed) return { payment, changed: false }
    if (failed.newlyFailed) {
      dispatchEventsInBackground(payment.userId, [
        { type: 'payment.failed', data: { payment: serializePayment(failed.payment) } },
      ])
    }
    return { payment: failed.payment, changed: failed.newlyFailed }
  }

  return { payment, changed: false }
}

/** Re-reads the stored state and returns the payment only if it belongs to the user. */
export async function refreshPaymentStatusForUser(
  userId: string,
  paymentId: string,
): Promise<{ payment: PaymentRow; changed: boolean } | null> {
  const current = await getPaymentForUser(userId, paymentId)
  if (!current) return null
  return syncPendingPayment(current)
}

export async function countPaymentsToday(userId: string): Promise<number> {
  const result = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(payPayments)
    .where(
      and(
        eq(payPayments.userId, userId),
        sql`(${payPayments.createdAt} AT TIME ZONE 'Africa/Luanda')::date = (now() AT TIME ZONE 'Africa/Luanda')::date`,
      ),
    )
  return Number(result[0]?.count ?? 0)
}
