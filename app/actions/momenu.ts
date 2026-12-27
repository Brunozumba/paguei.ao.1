'use server'

import { revalidatePath } from 'next/cache'
import { and, eq, gt } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { momenuPayments, paymentLinks, profiles } from '@/lib/db/schema'
import {
  createMomenuMcxPayment,
  createMomenuReferencePayment,
  getMomenuPaymentStatus,
  isMomenuConfigured,
  type CreateMomenuPaymentInput,
  type CreatedMomenuPayment,
  type MomenuSplitRecipient,
} from '@/lib/momenu/client'
import { normalizeMomenuPhone } from '@/lib/momenu/phone'
import {
  applyMomenuPaymentConfirmation,
  markMomenuPaymentFailed,
  splitColumns,
  toPaymentSummary,
  type MomenuPaymentRow,
} from '@/lib/momenu/settle'
import {
  LINK_PENDING_WINDOW_MINUTES,
  MAX_AMOUNT_CENTS,
  MOMENU_MIN_AMOUNT_CENTS,
  PAGUEI_FEE_PERCENT,
} from '@/lib/paguei/constants'
import { formatKz, parseKzToCents } from '@/lib/paguei/format'
import {
  computeSplit,
  isPayoutConfigured,
  isSplitAmountAllowed,
} from '@/lib/paguei/split'
import type { ActionResult, PaymentIntentSummary } from '@/lib/paguei/types'

const NOT_CONFIGURED =
  'O motor de pagamento ainda não está configurado. Adiciona a chave da MoMenu para começar a receber pagamentos.'

const idempotencySchema = z
  .string()
  .trim()
  .min(8, 'Pedido inválido. Tenta novamente.')
  .max(64, 'Pedido inválido. Tenta novamente.')
  .regex(/^[A-Za-z0-9-]+$/, 'Pedido inválido. Tenta novamente.')

const methodSchema = z.enum(['mcx', 'reference'], {
  error: 'Escolhe um método de pagamento.',
})

const phoneSchema = z
  .string()
  .trim()
  .min(9, 'Indica o teu número de telemóvel.')
  .max(24, 'Número inválido.')

const linkPaymentSchema = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]{4,32}$/, 'Link inválido.'),
  amount: z.string().trim().max(24, 'Valor inválido.').optional().default(''),
  method: methodSchema,
  phone: phoneSchema,
  idempotencyKey: idempotencySchema,
})

const verifySchema = z.object({
  paymentId: z
    .string()
    .trim()
    .regex(/^[0-9a-fA-F-]{36}$/, 'Pagamento inválido.'),
})

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error }
}

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Dados inválidos.'
}

function validateAmount(amountCents: number | null): string | null {
  if (amountCents === null || !Number.isFinite(amountCents) || amountCents <= 0) {
    return 'Valor inválido. Usa, por exemplo, 5.000,00.'
  }
  if (amountCents < MOMENU_MIN_AMOUNT_CENTS) {
    return `O valor mínimo é ${formatKz(MOMENU_MIN_AMOUNT_CENTS)}.`
  }
  if (amountCents > MAX_AMOUNT_CENTS) {
    return `O valor máximo é ${formatKz(MAX_AMOUNT_CENTS)}.`
  }
  if (!isSplitAmountAllowed(amountCents)) {
    return `O valor mínimo é ${formatKz(MOMENU_MIN_AMOUNT_CENTS)}.`
  }
  return null
}

function revalidateReceiveViews() {
  revalidatePath('/app')
  revalidatePath('/app/recebimentos')
  revalidatePath('/app/receber')
}

async function revalidateLinkPath(paymentLinkId: string | null) {
  if (!paymentLinkId) return
  const [link] = await db
    .select({ slug: paymentLinks.slug })
    .from(paymentLinks)
    .where(eq(paymentLinks.id, paymentLinkId))
    .limit(1)
  if (link) revalidatePath(`/pagar/${link.slug}`)
}

async function findPaymentByKey(userId: string, idempotencyKey: string) {
  const [row] = await db
    .select()
    .from(momenuPayments)
    .where(
      and(
        eq(momenuPayments.userId, userId),
        eq(momenuPayments.idempotencyKey, idempotencyKey),
      ),
    )
    .limit(1)
  return row ?? null
}

async function saveProviderData(
  paymentId: string,
  created: Extract<CreatedMomenuPayment, { ok: true }>,
): Promise<MomenuPaymentRow> {
  const [updated] = await db
    .update(momenuPayments)
    .set({
      transactionId: created.transactionId,
      operationId: created.operationId,
      referenceNumber: created.referenceNumber,
      entity: created.entity,
      dueDate: created.dueDate,
      invoiceUrl: created.invoiceUrl,
      ...splitColumns(created.split),
      updatedAt: new Date(),
    })
    .where(eq(momenuPayments.id, paymentId))
    .returning()
  return updated
}

async function executePayment(
  payment: MomenuPaymentRow,
  productName: string,
  beneficiary: MomenuSplitRecipient,
): Promise<{ ok: true; payment: MomenuPaymentRow } | { ok: false; error: string }> {
  const input: CreateMomenuPaymentInput = {
    paymentId: payment.id,
    amountCents: Number(payment.amountCents),
    phone: payment.phoneNumber,
    productName,
    split: beneficiary,
  }

  const created =
    payment.method === 'mcx'
      ? await createMomenuMcxPayment(input)
      : await createMomenuReferencePayment(input)

  if (!created.ok) {
    await markMomenuPaymentFailed(payment.id, created.code ?? 'request_failed').catch(
      (error) => console.error('[paguei] mark-payment-failed', error),
    )
    return { ok: false, error: created.message }
  }

  let updated = await saveProviderData(payment.id, created)

  if (created.status === 'failed') {
    updated =
      (await markMomenuPaymentFailed(payment.id, created.failureReason ?? 'failed')) ??
      updated
  }

  if (created.status === 'paid') {
    const settled = await applyMomenuPaymentConfirmation(payment.id, {
      invoiceUrl: created.invoiceUrl,
      split: created.split,
    })
    if (settled) updated = settled
  }

  return { ok: true, payment: updated }
}

export async function startLinkPaymentAction(input: {
  slug: string
  amount?: string
  method: 'mcx' | 'reference'
  phone: string
  idempotencyKey: string
}): Promise<ActionResult<PaymentIntentSummary>> {
  const parsed = linkPaymentSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  if (!isMomenuConfigured()) return fail(NOT_CONFIGURED)

  const slug = parsed.data.slug

  try {
    const [link] = await db
      .select()
      .from(paymentLinks)
      .where(eq(paymentLinks.slug, slug))
      .limit(1)

    if (!link) return fail('Este link de pagamento não existe.')
    if (link.status === 'paid') return fail('Este link já foi pago.')
    if (link.status !== 'active') {
      return fail('Este link já não está disponível para pagamento.')
    }

    const [owner] = await db
      .select({
        payoutIban: profiles.payoutIban,
        payoutName: profiles.payoutName,
        payoutNif: profiles.payoutNif,
      })
      .from(profiles)
      .where(eq(profiles.userId, link.userId))
      .limit(1)

    if (!owner || !isPayoutConfigured(owner)) {
      return fail(
        'Quem criou este link ainda não concluiu os dados de recebimento. Pede para atualizar a conta Paguei ou tenta mais tarde.',
      )
    }

    const amountCents =
      link.amountCents != null ? Number(link.amountCents) : parseKzToCents(parsed.data.amount)
    const amountError = validateAmount(amountCents)
    if (amountError || amountCents === null) return fail(amountError ?? 'Valor inválido.')

    const phone = normalizeMomenuPhone(parsed.data.phone)
    if (!phone) return fail('Usa um número angolano válido, por exemplo 923 456 789.')

    const idempotencyKey = parsed.data.idempotencyKey

    const [existing] = await db
      .select()
      .from(momenuPayments)
      .where(
        and(
          eq(momenuPayments.userId, link.userId),
          eq(momenuPayments.paymentLinkId, link.id),
          eq(momenuPayments.idempotencyKey, idempotencyKey),
        ),
      )
      .limit(1)
    if (existing) return { ok: true, data: toPaymentSummary(existing) }

    const windowStart = new Date(Date.now() - LINK_PENDING_WINDOW_MINUTES * 60 * 1000)
    const [pending] = await db
      .select({ id: momenuPayments.id })
      .from(momenuPayments)
      .where(
        and(
          eq(momenuPayments.paymentLinkId, link.id),
          eq(momenuPayments.status, 'pending'),
          gt(momenuPayments.createdAt, windowStart),
        ),
      )
      .limit(1)
    if (pending) {
      return fail(
        'Já existe um pagamento em curso para este link. Se já pagaste, verifica o estado desse pagamento; caso contrário, tenta novamente dentro de alguns minutos.',
      )
    }

    // Guarda já a repartição prevista; a MoMenu devolve os valores finais do
    // split na confirmação e no webhook.
    const expectedSplit = computeSplit(amountCents)

    const [created] = await db
      .insert(momenuPayments)
      .values({
        userId: link.userId,
        kind: 'link',
        paymentLinkId: link.id,
        method: parsed.data.method,
        amountCents,
        phoneNumber: phone,
        idempotencyKey,
        beneficiaryIban: owner.payoutIban,
        beneficiaryName: owner.payoutName,
        beneficiaryNif: owner.payoutNif,
        feeCents: expectedSplit.momenuFeeCents,
        netCents: expectedSplit.netCents,
        platformFeeCents: expectedSplit.pagueiFeeCents,
        beneficiaryCents: expectedSplit.beneficiaryCents,
        splitStatus: 'pending',
      })
      .onConflictDoNothing()
      .returning()

    if (!created) {
      const duplicate = await findPaymentByKey(link.userId, idempotencyKey)
      if (duplicate) return { ok: true, data: toPaymentSummary(duplicate) }
      return fail('Não foi possível iniciar o pagamento. Tenta novamente.')
    }

    const beneficiary: MomenuSplitRecipient = {
      iban: owner.payoutIban as string,
      beneficiaryName: (owner.payoutName as string).trim(),
      beneficiaryNif: (owner.payoutNif as string).trim().toUpperCase(),
      commissionPercent: PAGUEI_FEE_PERCENT,
      description: `Comissão Paguei (${PAGUEI_FEE_PERCENT}%) · ${link.title}`.slice(0, 120),
    }

    const outcome = await executePayment(created, `Pagamento · ${link.title}`, beneficiary)
    if (!outcome.ok) return fail(outcome.error)

    if (outcome.payment.status === 'paid') {
      revalidatePath(`/pagar/${slug}`)
      revalidateReceiveViews()
    }

    return { ok: true, data: toPaymentSummary(outcome.payment) }
  } catch (error) {
    console.error('[paguei] link-payment', error)
    return fail('Não foi possível iniciar o pagamento agora. Tenta novamente.')
  }
}

export async function verifyMomenuPaymentAction(input: {
  paymentId: string
}): Promise<ActionResult<PaymentIntentSummary>> {
  const parsed = verifySchema.safeParse(input)
  if (!parsed.success) return fail('Pagamento inválido.')

  try {
    const [payment] = await db
      .select()
      .from(momenuPayments)
      .where(eq(momenuPayments.id, parsed.data.paymentId))
      .limit(1)
    if (!payment) return fail('Pagamento não encontrado.')

    if (payment.status !== 'pending') {
      return { ok: true, data: toPaymentSummary(payment) }
    }

    if (!payment.transactionId) {
      return { ok: true, data: toPaymentSummary(payment) }
    }

    if (!isMomenuConfigured()) return fail(NOT_CONFIGURED)

    const status = await getMomenuPaymentStatus(payment.transactionId)
    if (!status.ok) {
      console.error('[paguei] verify-payment status error', status.code, status.message)
      return { ok: true, data: toPaymentSummary(payment) }
    }

    if (status.status === 'paid') {
      const settled = await applyMomenuPaymentConfirmation(payment.id, {
        invoiceUrl: status.invoiceUrl,
        paidAt: status.paidAt ? new Date(status.paidAt) : undefined,
        split: status.split,
      })
      if (settled) {
        await revalidateLinkPath(payment.paymentLinkId)
        revalidateReceiveViews()
        return { ok: true, data: toPaymentSummary(settled) }
      }
    }

    if (status.status === 'failed') {
      const failed =
        (await markMomenuPaymentFailed(payment.id, status.failureReason ?? 'failed')) ??
        payment
      await revalidateLinkPath(payment.paymentLinkId)
      return { ok: true, data: toPaymentSummary(failed) }
    }

    return { ok: true, data: toPaymentSummary(payment) }
  } catch (error) {
    console.error('[paguei] verify-payment', error)
    return fail('Não foi possível verificar o pagamento agora. Tenta novamente.')
  }
}
